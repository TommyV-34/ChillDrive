import {InstancedBufferAttribute,Vector4} from 'three';

// Deform render vertices only. Attribute for traffic, uniform for a single coupe.
export function damage(mat,uniform){
 const previous=mat.onBeforeCompile,tag=mat.customProgramCacheKey();
 mat.customProgramCacheKey=()=>tag+'-dent';
 mat.onBeforeCompile=function(s,r){
  previous.call(this,s,r);
  if(uniform)s.uniforms.bruise=uniform;
  s.vertexShader=(uniform?'uniform':'attribute')+' vec4 bruise;varying float dissolve; varying vec4 scar;\n'+s.vertexShader.replace('#include <begin_vertex>',`
   #include <begin_vertex>
   float level=floor(bruise.w*.5);
   scar=vec4(position-bruise.xyz,bruise.w-2.*level);
   dissolve=level/255.;
   vec3 push=normalize(vec3(bruise.x,(bruise.y-.54)*.7,bruise.z*.43)+vec3(.00001));
   transformed-=push*.12*scar.w*(1.-smoothstep(.06,.51+.44*scar.w,length(scar.xyz)));
  `);
  s.fragmentShader='varying float dissolve; varying vec4 scar;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
   if(dissolve>0.&&fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584))))<dissolve)discard;
   float force=scar.w*(1.-smoothstep(.1,.7,length(scar.xyz)));
   float scratch=abs(sin(scar.y*148.+scar.z*9.+scar.x*6.+1.3*sin(scar.z*13.)));
   outgoingLight=mix(outgoingLight,vec3(.58,.49,.41),force*(.18+.82*smoothstep(.83,.99,scratch)));
   #include <opaque_fragment>
  `);
 };
}
export function carDent(){
 const v=new Vector4(0,0,0,0);
 return {value:v,set(d){if(d)v.set(d.point.x,d.point.y,d.point.z,d.k);else v.w=0}};
}
export function dents(mesh){
 mesh.geometry.setAttribute('bruise',new InstancedBufferAttribute(new Float32Array(mesh.instanceMatrix.count*4),4));
}
export function mark(mesh,d,fade=0){
 const a=mesh.geometry.attributes.bruise;
 if(d)a.setXYZW(mesh.count,d.point.x,d.point.y,d.point.z,d.k);
 else a.setXYZW(mesh.count,0,0,0,0);
 if(fade)a.setW(mesh.count,(d?.k||0)+2*Math.round(255*fade));
 if(mesh.count===0)a.needsUpdate=true;
}

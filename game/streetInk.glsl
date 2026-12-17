// The upper right quadrant of cityPrints is reserved for 32 street stencils.
vec3 streetInk(float tile,vec2 uv){
 vec2 slot=vec2(mod(tile,4.),floor(tile*.25));
 vec2 loc=vec2(.5,0.)+(slot+.012+.976*clamp(uv,.0,1.))*vec2(.125,.0625);
 return texture2D(cityPrints,loc,-.46).rgb;
}
float mark(float delta,float radius,float aa){
 return 1.-smoothstep(radius-aa,radius+aa,abs(delta));
}

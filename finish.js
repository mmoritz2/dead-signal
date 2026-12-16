// Stable in the material UVs, including on the skinned fingers. Resolved
// condensation bends the highlight. Subpixel droplets become a satin film.
export function condensation(shader, cells, mask, depth) {
  shader.fragmentShader = shader.fragmentShader.replace(
    '#include <normal_fragment_maps>',
    `
    #include <normal_fragment_maps>
    vec2 beadGrid = ${cells};
    vec2 beadID=floor(beadGrid);
    vec3 seed=fract(beadID.xyx*vec3(.1031,.11369,.13787));
    seed+=dot(seed,seed.yzx+19.19);
    vec3 scatter=fract((seed.xxy+seed.yxx)*seed.zyx);
    vec2 within=fract(beadGrid)-(.25+.5*scatter.xy);
    float size=.053+.138*pow(scatter.z,3.);
    within.y*=.84+.25*scatter.y;
    vec2 p=within/size;
    float resolution=1.-smoothstep(.04,.31,length(fwidth(beadGrid)));
    float bead=resolution*(1.-smoothstep(.63,1.,dot(p,p)))*(${mask});
    vec2 slope=vec2(dot(p,normalize(dFdx(beadGrid)+vec2(.00001))),
                    dot(p,normalize(dFdy(beadGrid)+vec2(.00001))));
    normal=normalize(normal+vec3(slope,0.)*bead*${depth});
    specularStrength+=bead*1.89;
    diffuseColor.rgb*=1.-bead*.42;
  `,
  )
}

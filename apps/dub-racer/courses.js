// Original closed arcade circuits inspired by real locations, not surveyed road maps.
export const COURSES={
 coastal:{name:'COASTAL MASSIVE',subtitle:'海岸都市 · 高架道路',audio:'coastal-massive.mp3?v=24',half:7.2,seed:71,sky:0xaeccda,points:[[-20,12,0],[0,18,-180],[120,32,-340],[310,48,-420],[510,28,-370],[630,8,-200],[610,3,0],[490,6,160],[350,16,205],[210,43,300],[25,58,260],[-150,33,180],[-185,13,65]]},
 tokyo:{name:'TOKYO EXPRESS',subtitle:'首都高 · 新宿 · ナイトレース',audio:'tokyo-express.mp3?v=24',half:7.4,seed:501,sky:0x111f36,points:[[0,11,0],[0,13,-160],[40,27,-270],[170,36,-290],[300,31,-290],[440,18,-230],[470,12,-80],[420,21,20],[330,34,45],[300,47,180],[155,44,260],[20,25,230],[-70,12,130],[-100,9,45]]},
 jungle:{name:'JUNGLE PRESSURE',subtitle:'熱帯雨林 · 渓谷 · 滝',audio:'jungle-pressure.mp3?v=24',half:6.9,seed:742,sky:0x91b7a3,points:[[0,12,0],[25,15,-100],[110,30,-160],[125,51,-265],[230,76,-360],[370,90,-300],[425,69,-185],[375,43,-105],[440,32,20],[370,19,145],[255,45,205],[135,62,160],[45,38,240],[-90,24,170],[-125,16,65]]}
};
export const selectedCourse=key=>COURSES[key]||COURSES.coastal;

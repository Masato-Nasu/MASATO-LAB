// Original closed arcade circuits inspired by real locations, not surveyed road maps.
export const COURSES={
 coastal:{name:'COASTAL MASSIVE',subtitle:'海岸都市 · 高架道路',audio:'coastal-massive.mp3',half:7.2,seed:71,sky:0xaeccda,points:[[-20,12,0],[0,18,-180],[120,32,-340],[310,48,-420],[510,28,-370],[630,8,-200],[610,3,0],[490,6,160],[350,16,205],[210,43,300],[25,58,260],[-150,33,180],[-185,13,65]]},
 tokyo:{name:'TOKYO EXPRESS',subtitle:'首都高 · 新宿 · ナイトレース',audio:'tokyo-express.mp3',half:7.4,seed:501,sky:0x111f36,points:[[0,11,0],[0,13,-160],[40,27,-270],[170,36,-290],[300,31,-290],[440,18,-230],[470,12,-80],[420,21,20],[330,34,45],[300,47,180],[155,44,260],[20,25,230],[-70,12,130],[-100,9,45]]},
 hongkong:{name:'HONG KONG FEVER',subtitle:'九龍 · ネイザンロード · ネオン街',audio:'hong-kong-fever.mp3',half:6.6,seed:902,sky:0x25203d,points:[[0,4,0],[5,5,-140],[10,6,-320],[115,14,-410],[250,29,-370],[320,48,-250],[375,61,-150],[465,60,-85],[440,44,35],[320,30,46],[245,16,180],[120,8,225],[-12,6,170],[-75,6,75]]},
 bristol:{name:'MIDNIGHT BRISTOL',subtitle:'Whiteladies Road · Blackboy Hill · Clifton',audio:'midnight-bristol.mp3',half:6.4,seed:1978,sky:0x253344,points:[[0,8,0],[6,16,-120],[24,30,-245],[45,49,-390],[150,52,-465],[290,54,-420],[385,42,-320],[420,30,-215],[405,19,-90],[330,15,10],[232,24,110],[145,35,185],[35,25,165],[-85,15,90]]},
 jungle:{name:'JUNGLE PRESSURE',subtitle:'熱帯雨林 · 渓谷 · 滝',audio:'jungle-pressure.mp3',half:6.9,seed:742,sky:0x91b7a3,points:[[0,12,0],[25,15,-100],[110,30,-160],[125,51,-265],[230,76,-360],[370,90,-300],[425,69,-185],[375,43,-105],[440,32,20],[370,19,145],[255,45,205],[135,62,160],[45,38,240],[-90,24,170],[-125,16,65]]}
};
export const selectedCourse=key=>COURSES[key]||COURSES.coastal;

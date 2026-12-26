    function titleKey(value=''){
      return String(value).normalize('NFKC').toLowerCase().replace(/[‐‑‒–—―]/g,'-').replace(/\s+/g,' ').trim();
    }
    // Date provenance: independent repositories use GitHub created_at; MASATO-LAB
    // subprojects use the earliest commit of their path. Confirmed launch is preferred.
    // Do not infer an unknown publication date; keep undated entries last.
    const CHRONOLOGY = {
  "SANA VISION": {"date":"2026-12-22","source":"confirmed-launch","sourceRef":"https://masato-lab.pages.dev/apps/sana-vision/"},
  "BROKEN AI": {"date":"2026-12-20","source":"confirmed-launch","sourceRef":"https://masato-lab.pages.dev/apps/broken-ai/"},
  "JFLATBAD": {
    "date": "2026-11-21",
    "source": "repository-created",
    "sourceRef": "https://github.com/Masato-Nasu/JFLATBAD"
  },
  "PHI CODE": {
    "date": "2026-11-27",
    "source": "first-path-commit",
    "sourceRef": "https://github.com/Masato-Nasu/MASATO-LAB/commit/b717e7b60d3e663e2ba6d9cb8db3f6338690d25b"
  },
  "100% Horoscope": {
    "date": "2025-09-21",
    "source": "repository-created",
    "sourceRef": "https://github.com/Masato-Nasu/horoscope-100pct"
  },
  "JIJI FIGHTER": {
    "date": "2026-10-12",
    "source": "repository-created",
    "sourceRef": "https://github.com/Masato-Nasu/JIJI-FIGHTER"
  },
  "SUPERDETERMINISM": {
    "date": "2026-10-27",
    "source": "repository-created",
    "sourceRef": "https://github.com/Masato-Nasu/SUPERDETERMINISM"
  },
  "SANA RADIO": {
    "date": "2026-11-22",
    "source": "first-path-commit",
    "sourceRef": "https://github.com/Masato-Nasu/MASATO-LAB/commit/49381b9205435ffc3b5f5a850f3dbbb663edd719"
  },
  "DECIMALOOP": {
    "date": "2026-12-13",
    "source": "first-path-commit",
    "sourceRef": "https://github.com/Masato-Nasu/MASATO-LAB/commit/63fe0180a0fb3f264b4b81c72cb2c1db4c002451"
  },
  "ADMIRAL INDUSTRIES": {
    "date": "2026-11-23",
    "source": "first-path-commit",
    "sourceRef": "https://github.com/Masato-Nasu/MASATO-LAB/commit/51f7432cce3571f1b55e681af85018a3e3a35c07"
  },
  "FIGHTER JET": {
    "date": "2026-11-09",
    "source": "repository-created",
    "sourceRef": "https://github.com/Masato-Nasu/PERSONAL-JET"
  },
  "福引会場": {
    "date": "2026-10-17",
    "source": "repository-created",
    "sourceRef": "https://github.com/Masato-Nasu/FUKUBIKI-KAIJO"
  },
  "HYPER-HAIKU": {
    "date": "2026-04-19",
    "source": "repository-created",
    "sourceRef": "https://github.com/Masato-Nasu/HYPER-HAIKU"
  },
  "GRAMMAR STUDIO｜英文法教室": {
    "date": "2026-11-08",
    "source": "repository-created",
    "sourceRef": "https://github.com/Masato-Nasu/GRAMMAR-STUDIO"
  },
  "東都日報": {
    "date": "2026-11-18",
    "source": "repository-created",
    "sourceRef": "https://github.com/Masato-Nasu/TOTO-NIPPO"
  },
  "CODE 904": {
    "date": "2026-04-12",
    "source": "repository-created",
    "sourceRef": "https://github.com/Masato-Nasu/CODE904"
  },
  "DUB RIDDIM": {
    "date": "2026-11-15",
    "source": "repository-created",
    "sourceRef": "https://github.com/Masato-Nasu/DUB-RIDDIM"
  },
  "DUB SIREN": {
    "date": "2026-11-07",
    "source": "repository-created",
    "sourceRef": "https://github.com/Masato-Nasu/DUB-SIREN"
  },
  "MIRROR — Metacognitive AI": {
    "date": "2026-11-01",
    "source": "repository-created",
    "sourceRef": "https://github.com/Masato-Nasu/MIRROR"
  },
  "MESSAGE BOTTLE": {
    "date": "2026-11-07",
    "source": "repository-created",
    "sourceRef": "https://github.com/Masato-Nasu/MESSAGE-BOTTLE"
  },
  "JOMAKU": {
    "date": "2026-10-17",
    "source": "repository-created",
    "sourceRef": "https://github.com/Masato-Nasu/JOMAKU"
  },
  "GS Visualizer": {
    "date": "2026-09-22",
    "source": "repository-created",
    "sourceRef": "https://github.com/Masato-Nasu/GS-Visualizer"
  },
  "DATA BOTTLE": {
    "date": "2026-08-10",
    "source": "repository-created",
    "sourceRef": "https://github.com/Masato-Nasu/DATA-BOTTLE"
  },
  "KUSUDAMA": {
    "date": "2026-10-15",
    "source": "repository-created",
    "sourceRef": "https://github.com/Masato-Nasu/KUSUDAMA"
  },
  "TANGO-CHO2": {
    "date": "2026-09-07",
    "source": "repository-created",
    "sourceRef": "https://github.com/Masato-Nasu/TANGO-CHO2"
  },
  "一服 — Digital Ritual": {
    "date": "2026-10-25",
    "source": "repository-created",
    "sourceRef": "https://github.com/Masato-Nasu/IPPUKU"
  },
  "AFTERLIGHT RIPPLE": {
    "date": "2026-10-04",
    "source": "repository-created",
    "sourceRef": "https://github.com/Masato-Nasu/AFTERLIGHT"
  },
  "SILVER GARAGE ADVENT · CAFE RACER": {
    "date": "2026-09-21",
    "source": "repository-created",
    "sourceRef": "https://github.com/Masato-Nasu/SILVER-GARAGE-ADVENT-CAFE-RACER"
  },
  "DOUBLE QR": {
    "date": "2026-10-10",
    "source": "repository-created",
    "sourceRef": "https://github.com/Masato-Nasu/DOUBLE-QR"
  },
  "SILVER GARAGE ADVENT · STREETFIGHTERS": {
    "date": "2026-09-21",
    "source": "repository-created",
    "sourceRef": "https://github.com/Masato-Nasu/SILVER-GARAGE-ADVENT-STREETFIGHTERS"
  },
  "ONE-TIME VAULT": {
    "date": "2026-10-11",
    "source": "repository-created",
    "sourceRef": "https://github.com/Masato-Nasu/ONE-TIME-VAULT"
  },
  "SILVER GARAGE ADVENT · HOT ROD": {
    "date": "2026-09-21",
    "source": "repository-created",
    "sourceRef": "https://github.com/Masato-Nasu/SILVER-GARAGE-ADVENT-HOTROD"
  },
  "HOLE — Transparent Phone": {
    "date": "2026-10-12",
    "source": "repository-created",
    "sourceRef": "https://github.com/Masato-Nasu/HOLE"
  },
  "付喪神の独り言": {
    "date": "2026-08-22",
    "source": "repository-created",
    "sourceRef": "https://github.com/Masato-Nasu/TSUKUMOGAMI-MONOLOGUE"
  },
  "SANA LANGUAGE": {
    "date": "2026-07-23",
    "source": "repository-created",
    "sourceRef": "https://github.com/Masato-Nasu/SANA-LANGUAGE"
  },
  "SANA LENS": {
    "date": "2026-12-19",
    "source": "confirmed-launch",
    "sourceRef": "https://masato-lab.pages.dev/apps/sana-language/lens/"
  },
  "SANA LENZ": {
    "date": "2026-12-19",
    "source": "confirmed-launch",
    "sourceRef": "https://masato-lab.pages.dev/apps/sana-language/lens/"
  },
  "Turing RDStream Motion": {
    "date": "2026-09-19",
    "source": "repository-created",
    "sourceRef": "https://github.com/Masato-Nasu/Turing-RDStream-Motion"
  },
  "DREAM ANALYZER": {
    "date": "2026-08-16",
    "source": "repository-created",
    "sourceRef": "https://github.com/Masato-Nasu/DREAM-ANALYZER"
  },
  "ZERO BOOKMARK": {
    "date": "2026-09-20",
    "source": "repository-created",
    "sourceRef": "https://github.com/Masato-Nasu/ZERO-BOOKMARK"
  },
  "TRASH TO TRACK": {
    "date": "2026-08-11",
    "source": "repository-created",
    "sourceRef": "https://github.com/Masato-Nasu/TRASH-TO-TRACK"
  },
  "REALTIME TRANSLATOR": {
    "date": "2026-08-15",
    "source": "repository-created",
    "sourceRef": "https://github.com/Masato-Nasu/REALTIME-TRANSLATOR"
  },
  "PHYSICAL LETTER": {
    "date": "2026-09-20",
    "source": "repository-created",
    "sourceRef": "https://github.com/Masato-Nasu/PHYSICAL-LETTER"
  },
  "FOG GLASS": {
    "date": "2026-07-12",
    "source": "repository-created",
    "sourceRef": "https://github.com/Masato-Nasu/fog-glass-camera"
  },
  "glyph-cypher-6seg-revised": {
    "date": "2026-06-27",
    "source": "repository-created",
    "sourceRef": "https://github.com/Masato-Nasu/glyph-cypher-6seg-revised"
  },
  "5 WORDS": {
    "date": "2026-08-09",
    "source": "repository-created",
    "sourceRef": "https://github.com/Masato-Nasu/5WORDS"
  },
  "7D CAMERA": {
    "date": "2026-08-02",
    "source": "repository-created",
    "sourceRef": "https://github.com/Masato-Nasu/7d-camera"
  },
  "TOKTOK": {
    "date": "2026-08-08",
    "source": "repository-created",
    "sourceRef": "https://github.com/Masato-Nasu/TOKTOK"
  },
  "KANON": {
    "date": "2026-08-09",
    "source": "repository-created",
    "sourceRef": "https://github.com/Masato-Nasu/KANON"
  },
  "Day-Grid": {
    "date": "2026-07-17",
    "source": "repository-created",
    "sourceRef": "https://github.com/Masato-Nasu/Day-Grid"
  },
  "TIME WILL TELL": {
    "date": "2026-08-08",
    "source": "repository-created",
    "sourceRef": "https://github.com/Masato-Nasu/TIME-WILL-TELL"
  },
  "glyph-cypher-6seg": {
    "date": "2026-06-20",
    "source": "repository-created",
    "sourceRef": "https://github.com/Masato-Nasu/glyph-cypher-6seg"
  },
  "DEM HIDDEN CYPHER": {
    "date": "2026-05-23",
    "source": "repository-created",
    "sourceRef": "https://github.com/Masato-Nasu/DEM-HIDDEN-CYPHER"
  },
  "6 SEG SCRIPT": {
    "date": "2026-06-14",
    "source": "repository-created",
    "sourceRef": "https://github.com/Masato-Nasu/6-SEG-SCRIPT"
  },
  "YEAR 4000 O-PARTS": {
    "date": "2026-05-24",
    "source": "repository-created",
    "sourceRef": "https://github.com/Masato-Nasu/YEAR4000-O-PARTS"
  },
  "言い間違い採取帳": {
    "date": "2026-05-30",
    "source": "repository-created",
    "sourceRef": "https://github.com/Masato-Nasu/iimachigai-saishuchou"
  },
  "KAKEI-BO3": {
    "date": "2026-06-13",
    "source": "repository-created",
    "sourceRef": "https://github.com/Masato-Nasu/KAKEI-BO3"
  },
  "6 SEG CLOCK": {
    "date": "2026-06-13",
    "source": "repository-created",
    "sourceRef": "https://github.com/Masato-Nasu/6-seg-clock"
  },
  "DONE": {
    "date": "2026-06-13",
    "source": "repository-created",
    "sourceRef": "https://github.com/Masato-Nasu/DONE"
  },
  "A massage to you!": {
    "date": "2026-04-25",
    "source": "repository-created",
    "sourceRef": "https://github.com/Masato-Nasu/a-message-to-you"
  },
  "Turing-Cypher": {
    "date": "2026-05-09",
    "source": "repository-created",
    "sourceRef": "https://github.com/Masato-Nasu/Turing-Cypher"
  },
  "AIのひとりごと": {
    "date": "2026-05-03",
    "source": "repository-created",
    "sourceRef": "https://github.com/Masato-Nasu/AI_no_hitorigoto"
  },
  "KIREI FILTER AIR": {
    "date": "2026-05-03",
    "source": "repository-created",
    "sourceRef": "https://github.com/Masato-Nasu/KIREI-FILTER-AIR"
  },
  "Turing Cypher 2": {
    "date": "2026-05-10",
    "source": "repository-created",
    "sourceRef": "https://github.com/Masato-Nasu/Turing-Cypher-2"
  },
  "KAKEI-BO2": {
    "date": "2026-05-05",
    "source": "repository-created",
    "sourceRef": "https://github.com/Masato-Nasu/KAKEI-BO2"
  },
  "kakei-bo": {
    "date": "2026-04-05",
    "source": "repository-created",
    "sourceRef": "https://github.com/Masato-Nasu/KAKEI-BO"
  },
  "inner-animal": {
    "date": "2026-05-04",
    "source": "repository-created",
    "sourceRef": "https://github.com/Masato-Nasu/inner-animal"
  },
  "放課後CAMERA": {
    "date": "2026-03-21",
    "source": "repository-created",
    "sourceRef": "https://github.com/Masato-Nasu/HOKAGO-CAMERA"
  },
  "WakeMusic": {
    "date": "2026-02-15",
    "source": "repository-created",
    "sourceRef": "https://github.com/Masato-Nasu/WakeMusic_Rebuild"
  },
  "Kirei-Filter": {
    "date": "2026-04-03",
    "source": "repository-created",
    "sourceRef": "https://github.com/Masato-Nasu/Kirei-Filter"
  },
  "VISUALIZED-THEREMIN-2": {
    "date": "2025-11-27",
    "source": "repository-created",
    "sourceRef": "https://github.com/Masato-Nasu/VISUALIZED-THEREMIN-2"
  },
  "Reaction–Diffusion (RD)": {
    "date": "2025-11-07",
    "source": "repository-created",
    "sourceRef": "https://github.com/Masato-Nasu/Gray-Scott-Visualizer-Pt.2"
  },
  "Glance Note": {
    "date": "2026-03-13",
    "source": "repository-created",
    "sourceRef": "https://github.com/Masato-Nasu/Glance-Note"
  },
  "AERIAL — Theremin Recorder": {
    "date": "2025-10-12",
    "source": "repository-created",
    "sourceRef": "https://github.com/Masato-Nasu/AERIAL"
  },
  "Mandelbrot Explorer (UltraDeep)": {
    "date": "2025-12-16",
    "source": "repository-created",
    "sourceRef": "https://github.com/Masato-Nasu/Mandelbrot-Explorer-2"
  },
  "UNNECESSARY BEING / 無用生成": {
    "date": "2026-11-29",
    "source": "first-path-commit",
    "sourceRef": "https://github.com/Masato-Nasu/MASATO-LAB/commit/b85b1d7229cf60aa0d7920111ae094be3da043fe"
  },
  "EphemeralCypher / エフェメラルサイファー": {
    "date": "2025-09-22",
    "source": "repository-created",
    "sourceRef": "https://github.com/Masato-Nasu/Ephemeral-Cypher"
  },
  "Photo Translator / 画像タグ翻訳 PWA": {
    "date": "2026-01-02",
    "source": "repository-created",
    "sourceRef": "https://github.com/Masato-Nasu/Photo-Translator"
  },
  "PocketBridge": {
    "date": "2026-02-11",
    "source": "repository-created",
    "sourceRef": "https://github.com/Masato-Nasu/POCKET-BRIDGE"
  },
  "Siren Terminal": {
    "date": "2025-10-26",
    "source": "repository-created",
    "sourceRef": "https://github.com/Masato-Nasu/SirenTerminal"
  },
  "LyricsPocket": {
    "date": "2026-02-07",
    "source": "repository-created",
    "sourceRef": "https://github.com/Masato-Nasu/LyricsPocket"
  },
  "Oulipo〈S+7〉": {
    "date": "2025-11-02",
    "source": "repository-created",
    "sourceRef": "https://github.com/Masato-Nasu/Oulipo-S-7-"
  },
  "TANGO-CHO": {
    "date": "2026-01-10",
    "source": "repository-created",
    "sourceRef": "https://github.com/Masato-Nasu/TANGO-CHO"
  },
  "SEQUENCE MICROSCOPE": {
    "date": "2026-12-02",
    "source": "first-path-commit",
    "sourceRef": "https://github.com/Masato-Nasu/MASATO-LAB/commit/00e79ccdc011a636bd824086497a91e7dff8728d"
  },
  "SANA TIME SERVICE": {
    "date": "2026-12-05",
    "source": "first-path-commit",
    "sourceRef": "https://github.com/Masato-Nasu/MASATO-LAB/commit/21ea03f46348dbb1c47ff28995a168611ec46715"
  },
  "ETERNAL ELEVATOR": {
    "date": "2026-12-04",
    "source": "first-path-commit",
    "sourceRef": "https://github.com/Masato-Nasu/MASATO-LAB/commit/173b811203357b0ac7b10d362fd7bf0636c620c9"
  },
  "OMIKUJI": {
    "date": "2026-11-30",
    "source": "first-path-commit",
    "sourceRef": "https://github.com/Masato-Nasu/MASATO-LAB/commit/7e577a012ed425766b84d168a03e7e0662a0e670"
  },
  "SANA ENCYCLOPAEDIA": {
    "date": "2026-12-06",
    "source": "first-path-commit",
    "sourceRef": "https://github.com/Masato-Nasu/MASATO-LAB/commit/4c4e4efd490d27c9a483e46e2489df2a249483d3"
  },
  "SANA SEARCH": {
    "date": "2026-12-05",
    "source": "first-path-commit",
    "sourceRef": "https://github.com/Masato-Nasu/MASATO-LAB/commit/3f51d895c231639d3b18902e7e7cfe4dbfe9620f"
  },
  "SECOND SIGHT": {
    "date": "2026-10-10",
    "source": "repository-created",
    "sourceRef": "https://github.com/Masato-Nasu/SECOND-SIGHT"
  },
  "DECIMALOOP RESEARCH REPORT": {
    "date": "2026-12-17",
    "source": "first-path-commit",
    "sourceRef": "https://github.com/Masato-Nasu/MASATO-LAB/commit/0d07e2eeea76d29ba7c4a34b9e853403f5df2dcf"
  },
  "DECIMALOOP CHALLENGE 001": {
    "date": "2026-12-18",
    "source": "confirmed-launch",
    "sourceRef": "https://masato-lab.pages.dev/decimaloop-challenge/"
  },
  "LAB 01 携帯（Androidアプリ）": {"date":"2026-12-20","source":"confirmed-launch","sourceRef":"https://masato-lab.pages.dev/apps/lab01/android/"}
};
    const dateIndex=new Map(Object.entries(CHRONOLOGY).map(([name,value])=>[titleKey(name),value]));
    export const dateLabel={"repository-created":"GitHubリポジトリ登録日","first-path-commit":"GitHub初回記録日","confirmed-launch":"公開開始日","explicit-date":"登録された日付"};
    export function toolDate(tool){
      for(const value of [tool.date,tool.publishedAt,tool.publicationDate,tool.createdAt,tool.createdDate]){
        if(typeof value!=='string')continue;
        if(/^\d{4}-\d{2}-\d{2}$/.test(value)&&Number.isFinite(Date.parse(value)))return {date:value,source:'explicit-date'};
        if(/^\d{4}-\d{2}-\d{2}T/.test(value)&&Number.isFinite(Date.parse(value)))return {date:new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Tokyo',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date(value)),source:'explicit-date'};
      }
      return dateIndex.get(titleKey(tool.title))||{date:'',source:''};
    }
    export function newestFirst(items){return items.slice().sort((a,b)=>toolDate(b).date.localeCompare(toolDate(a).date));}

export function todayJst(){return new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Tokyo',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());}

(()=>{
'use strict';
// Add new announcements here; the home page displays the latest five.
const news=[
["2026-12-29","RELEASE","「SANA LENS」の提供開始および取扱説明書について","Release of SANA LENS and Its User Manual","当社は、SANA文字をカメラで読み取り、日本語で表示する装置「SANA LENS」の提供を開始いたしました。対応している文字は1種類です。取扱説明書はSANA文字で作成しており、お読みになるには本製品が必要です。お読みになれない場合は、取扱説明書をご確認ください。","ADMIRAL INDUSTRIES has launched SANA LENS, a device that reads the SANA script through the camera and displays it in Japanese. One script is supported. The user manual is written in the SANA script, and the product is required to read it. If you are unable to read it, please consult the user manual.","products/sana-lens/","sana-lens-release"],
["2026-12-29","RELEASE","「B-SIDE」の提供開始および経営方針の裏返しについて","Release of B-SIDE and Turning Over of the Management Policy","当社は、文を裏返す装置「B-SIDE」の提供を開始いたしました。提供に先立ち、当社の経営方針を裏返し、業務への影響を調査した結果、影響は認められませんでした。従来の方針は元に戻すことで閲覧できますが、キーは「社外秘」です。","ADMIRAL INDUSTRIES has launched B-SIDE, a device for turning text over. Prior to release, we turned over our own management policy; an investigation into the effect on operations found none. The previous policy can be read by turning it back, but the key is 「社外秘」 (company confidential).","products/b-side/","b-side-release"],
["2026-12-27","CORPORATE","業務効率化に伴う余剰時間の返還について","Return of Time Saved Through Operational Efficiency","当社は、業務効率化によって生じた余剰時間を、従業員に返還することを決定いたしました。返還された時間については、新たな業務への充当を原則として禁止いたします。なお、余剰時間の有効活用については、現時点で検討する予定はございません。","ADMIRAL INDUSTRIES has resolved to return all time saved through operational efficiency improvements to its employees. As a general rule, the returned time shall not be allocated to additional work. The Company currently has no plans to consider the effective utilization of this time.","#governance","return-of-surplus-time"],
["2026-12-27","RELEASE","現実世界翻訳装置「SANA VISION」の提供開始","SANA VISION — Reality Translation System released","当社は、現実世界の物体を人工言語SANAで表現する視覚認識装置「SANA VISION」の提供を開始いたしました。撮影した物体の名称をサナ語・日本語・英語で表示します。認識処理は端末内で完結し、外部APIを必要としません。なお、翻訳先の文明の実在性につきましては、確認を予定しておりません。","ADMIRAL INDUSTRIES has launched SANA VISION, a visual recognition system that describes objects in the real world in the constructed SANA language. It displays the names of photographed objects in SANA, Japanese and English. Recognition is performed on the device without external APIs. We have no plans to verify the existence of the civilization receiving the translation.","products/sana-vision/","sana-vision-release"],
["2026-12-23","CORPORATE","2027年度経営目標の設定見送りについて","Notice Regarding the Non-Establishment of Management Targets for 2027","当社は2027年度の経営目標について、設定を見送ることを決定いたしました。目標の設定によって将来の可能性が限定されることを懸念したものです。なお、目標を設定しないという方針についても、達成目標には含めないものといたします。","ADMIRAL INDUSTRIES has decided not to establish management targets for fiscal year 2027. This decision reflects concerns that predefined objectives may restrict future possibilities. The policy of not establishing targets shall itself be excluded from performance objectives.","#ir","management-targets-2027"],
["2026-12-20","RELEASE","BROKEN AI（CNI-01）を製品ラインナップに追加","BROKEN AI (CNI-01) joins the product portfolio","当社は、閉鎖式天然知能「BROKEN AI（CNI-01）」の取り扱いを開始いたしました。モデルの読み込みを必要とせず、即時に応答いたします。なお、回答の正確性の向上につきましては、予定しておりません。","We have added BROKEN AI (CNI-01), a Closed Natural Intelligence that answers on the subject of each question and reaches a contradictory conclusion. It requires no model download and responds immediately. There are currently no plans to improve the accuracy of its answers.","products/broken-ai/","broken-ai-release"],
["2026-12-19","RELEASE","無用生成の収蔵作品の拡充について","Expansion of the UNNECESSARY BEING collection","当社は、文化事業として公開している「無用生成」の収蔵作品を、5ジャンルに各10点、合計50点追加いたしました。収蔵作品は計107点となります。なお、追加された作品の用途についても、調査を予定しておりません。","We have added 50 works to UNNECESSARY BEING, our cultural initiative, ten for each of the five genres. The collection now comprises 107 works. No investigation into the practical applications of the added works is planned.","#culture","unnecessary-being"],
["2026-12-19","RELEASE","SANA ENCYCLOPAEDIAを共通の根拠とする放送・報道・検索の提供について","Provision of Broadcasting, Reporting and Search Based on a Common Source, SANA ENCYCLOPAEDIA","当社は、SANA RADIO、東都日報およびSANA SEARCHにおいて、SANA ENCYCLOPAEDIAの記述を共通の根拠とする運用を開始いたしました。これにより、通信費を要さずに、谷の放送、谷の便りおよび谷の項目の検索をご利用いただけます。放送圏は谷の下流とし、北の港、東の丘および南の島を含みます。なお、これらの内容が記載対象の世界の実態と一致するかについては、確認を予定しておりません。","ADMIRAL INDUSTRIES has begun using SANA ENCYCLOPAEDIA as a common source for SANA RADIO, Toto Nippo and SANA SEARCH. Users may now receive broadcasts from the valley, reports from the valley, and search results for entries of the valley, without any communication charges. The broadcast area is defined as the lower reaches of the valley, including the northern harbor, the eastern hill and the southern island. We have no plans to verify whether this content matches the actual state of the world it documents.","products/sana-radio/","sana-encyclopaedia-common-source"],
["2026-12-18","RELEASE","架空世界の百科事典「SANA ENCYCLOPAEDIA」の刊行について","Publication of SANA ENCYCLOPAEDIA","当社は、文化事業の一環として、架空世界の百科事典「SANA ENCYCLOPAEDIA」の刊行を開始いたしました。言語、文化、宗教、風俗などを、人工言語SANAとその文字で記録し、順次公開してまいります。なお、記載対象となる世界の実在につきましては、確認を予定しておりません。","As part of our cultural initiatives, we have begun publishing SANA ENCYCLOPAEDIA, an encyclopaedia of an imaginary world. Its language, culture, religion and customs are documented in the constructed SANA language and script, with further pages to be released over time. We have no plans to verify the existence of the world documented.","products/sana-encyclopaedia/","sana-encyclopaedia-release"],
["2026-12-16","CORPORATE","業務効率化に伴う余剰時間の取り扱いについて","Policy on the Allocation of Time Saved through Operational Efficiency","当社は、業務効率化によって生じた余剰時間を、非生産的活動に充当する方針を決定いたしました。これにより、業務効率化に伴う生産性の向上を相殺できる見込みです。なお、余剰時間の有効活用については、現時点で予定しておりません。","ADMIRAL INDUSTRIES has adopted a policy of allocating time saved through operational efficiency to non-productive activities. This is expected to offset the resulting gains in productivity. There are currently no plans to make productive use of the surplus time.","#governance","surplus-time-policy"],
["2026-12-13","IR","需要発生に伴う事業リスクについて","Business Risks Associated with Emerging Demand","当社は、製品に対する需要の発生を、経営上の潜在的なリスクとして認識しております。需要への対応が、当社の独創性を損なう可能性があるためです。今後、需要の拡大が認められた場合には、製品のさらなる非合理化を検討してまいります。","ADMIRAL INDUSTRIES recognizes the emergence of demand for its products as a potential business risk. Responding to demand may compromise our originality. Should demand increase, we will consider introducing further irrationality into our products.","#ir","emerging-demand-risk"],
["2026-12-09","IR","無用性の上方修正に関するお知らせ","Upward Revision of the Uselessness Forecast","当社は、2027年度における無用性の見通しを上方修正いたしました。当初の想定を上回る無用性が確保される見込みとなったためです。なお、本修正に伴う売上高及び営業利益への貢献は見込んでおりません。","ADMIRAL INDUSTRIES has revised its uselessness forecast for fiscal year 2027 upward. This revision reflects anticipated levels of uselessness exceeding our initial projections. The revision is not expected to contribute to net sales or operating profit.","#ir","uselessness-forecast-revision"],
["2026-12-06","CORPORATE","経営監査の結果について","Results of the Management Audit","当社は、経営活動の適正性を確認するため、社内監査を実施いたしました。監査の結果、経営上の合理性は認められませんでした。当社の経営方針に照らし、是正措置は不要と判断いたしました。","ADMIRAL INDUSTRIES conducted an internal audit to assess the appropriateness of its management practices. The audit found no evidence of rationality in our management operations. In accordance with our corporate policy, no corrective action was deemed necessary.","#governance","management-audit"],
["2026-12-05","RELEASE","平行世界の新聞「東都日報」を製品ラインナップに追加","THE TOTO DAILY NEWS joins the product portfolio","当社は、平行世界の日常を報じる新聞「東都日報」の取り扱いを開始しました。今日から前後50年の朝刊を発行できます。報道対象は現実世界に限定しておりません。","We have added THE TOTO DAILY NEWS, a newspaper reporting everyday life in a parallel world, to our portfolio. Morning editions can be issued for dates up to fifty years before or after today. Our coverage is not restricted to the actual world.","products/toto-nippo/","toto-nippo-release"],
["2026-12-05","CORPORATE","一部製品の終売に関するお知らせ","Notice of product discontinuation","事業ポートフォリオの見直しに伴い、2026年12月5日付でJIJI FIGHTER、DUB SIREN、IPPUKU、KUSUDAMA、100% HOROSCOPE、OMIKUJI、HYPER HAIKU、MESSAGE BOTTLEの8製品の取り扱いを終了いたしました。各作品はMASATO LABにて引き続きご利用いただけます。なお、当社における需要の有無は、今回の判断の基準としておりません。","Following a review of our portfolio, we discontinued eight products on December 5, 2026: JIJI FIGHTER, DUB SIREN, IPPUKU, KUSUDAMA, 100% HOROSCOPE, OMIKUJI, HYPER HAIKU and MESSAGE BOTTLE. The works remain available through MASATO LAB. The presence or absence of demand was not a criterion for this decision.","#discontinued","product-discontinuation"],
["2026-12-05","RELEASE","標準時報サービス「SANA TIME SERVICE」の提供開始","SANA TIME SERVICE enters service","当社は翌日午前零時を基準とした標準時の表示及び時報サービスを開始しました。標準時の変更に伴う一日の長さの変更はございません。表示にはデザイン会長が手掛けた腕時計の液晶数字を再構成した書体を採用しています。","We have launched a standard time service referenced to the next midnight. The length of a day is unaffected. The display reconstructs the LCD numerals from a wristwatch designed by our design chairman.","products/sana-time/","sana-time-release"],
["2026-12-05","RELEASE","架空情報検索サービス「SANA SEARCH」の提供を開始","SANA SEARCH launches","当社は、現実世界に存在しない情報の検索サービスを開始しました。検索対象が存在しない場合は、新たに情報を生成する機能を備えております。","We have launched a search service for information that does not exist in the actual world. Where no information exists, the service can generate it.","products/sana-search/","sana-search-release"],
["2026-12-05", "RELEASE", "「エターナルエレベーター」運行開始", "ETERNAL ELEVATOR enters service", "どの階をお選びいただいても、到着後は次のエレベーターにお乗り継ぎいただけます。", "Whichever floor you select, another elevator will be waiting for you on arrival.", "products/eternal-elevator/", "eternal-elevator-release"],
["2026-12-02","CORPORATE","定時株主総会の開催結果について","Results of the Annual General Meeting","当社は本日、定時株主総会を開催いたしました。株主が存在しないため、すべての議案について反対意見はなく、全会一致で承認されたものといたしました。当社は今後も、株主との良好な関係の維持に努めてまいります。","ADMIRAL INDUSTRIES held its Annual General Meeting today. In the absence of shareholders, no objections were raised, and all resolutions were deemed unanimously approved. We remain committed to maintaining positive relationships with our shareholders.","#ir","annual-general-meeting"],
["2026-11-30","RELEASE","非合理的意思決定支援装置「OMIKUJI」を発売","OMIKUJI released","当社は観音百籤を搭載したOMIKUJIの提供を開始しました。判断結果にかかわらず、所定の引き出しを開けてお受け取りください。","OMIKUJI is now available with one hundred Kannon fortunes. All decisions must be collected from the designated drawer.","products/omikuji/","omikuji-release"],
["2026-11-30","RELEASE","一回限りの祝福伝達装置「KUSUDAMA」を製品ラインナップに追加","KUSUDAMA joins the product portfolio","祝福する瞬間を贈るKUSUDAMAを追加しました。祝福の量産化を推進する一方、同一の祝福の再開封については制限を設けております。","We have added KUSUDAMA, a device for gifting a moment of celebration. While promoting the mass production of celebrations, we restrict repeated openings of the same celebration.","products/kusudama/","kusudama"],
["2026-11-30","RELEASE","非生産的時間創出装置「IPPUKU」を製品ラインナップに追加","IPPUKU joins the product portfolio","一服するという所作をデジタル化したIPPUKUを追加しました。本製品の導入による業務効率の向上は、当社の目標に含まれておりません。","IPPUKU digitizes the ritual of taking a break. Improvements in operational efficiency are not among our objectives for this product.","products/ippuku/","ippuku"],
["2026-11-30","CORPORATE","製品ポートフォリオの再編及び文化事業の独立について","Portfolio reorganization and establishment of cultural initiatives","公開製品を6製品に再編し、無用生成を文化事業へ移管しました。文化事業の収益化については、現時点で予定しておりません。","Our portfolio now comprises six released products. UNNECESSARY BEING has been transferred to cultural initiatives. Monetization is not currently planned.","#products","portfolio-reorganization"],
["2026-11-30","R&D","非合理的意思決定支援事業への参入について","Entry into chance-based decision support","合理的な判断が困難な場合に備え、OMIKUJIの開発を進めております。発売時期は未定です。","OMIKUJI is in development for situations where rational judgment is difficult. No release date has been determined.","#products","omikuji-development"],
  [
    "2026-11-30",
    "RELEASE",
    "無用生成（UNNECESSARY BEING）を公開",
    "UNNECESSARY BEING released",
    "無用なものを無用なまま収蔵する作品「無用生成」を公開しました。初回公開は5ジャンル、55枚です。なお、収蔵作品の用途については調査を予定しておりません。",
    "We have released UNNECESSARY BEING, a collection of unnecessary things preserved as such. The initial collection comprises 55 cards across five genres. No investigation into their practical applications is planned.",
    "#culture",
    "unnecessary-being"
  ],
  [
    "2026-11-29",
    "CORPORATE",
    "経営合理化の完了及び非合理性の戦略的導入について",
    "Completion of corporate rationalization and strategic introduction of irrationality",
    "アドミラルインダストリーは、経営合理化を推進した結果、人的資本を1名にまで最適化することに成功いたしました。一方、合理性の徹底が独創性を阻害する可能性が判明したため、今後は非合理性を経営資源として積極的に活用してまいります。なお、代表取締役AI社長・開 愛の意識の有無については、引き続き調査中です。本件による業績への影響は、業績の評価基準が存在しないため、現時点では不明です。以上",
    "Admiral Industries has successfully optimized its human capital down to one individual. Having identified the possibility that excessive rationality inhibits originality, we will actively employ irrationality as a management resource. The existence of consciousness in our AI President & CEO, Ai Hiraki, remains under investigation. The impact on business performance is currently unknown, as no performance evaluation criteria exist. End of statement.",
    "#ir",
    "strategic-irrationality"
  ],
  [
    "2026-11-24",
    "CORPORATE",
    "全4製品の価格を0円に設定",
    "All four products now offered at ¥0",
    "製品ページに価格と購入ボタンを追加しました。決済・会員登録は不要です。外部APIの利用料金は別途発生する場合があります。",
    "Product pages now show a price and purchase button. No payment or registration is required; external API usage may incur separate charges.",
    "#products",
    "products"
  ],
  [
    "2026-11-24",
    "CORPORATE",
    "コーポレートサイトの表示を改善",
    "Corporate website design refinements",
    "ロゴの輪郭や文字の組版を調整し、製品画像に重なっていた番号ラベルを削除しました。",
    "We refined the logo and typography and removed number labels that obscured product images.",
    "",
    "site-design"
  ],
  [
    "2026-11-23",
    "CORPORATE",
    "2027年度経営計画を公開",
    "FY2027 business plan published",
    "経営方針・事業報告を掲載しました。発明的な体験を持続可能な開発につなげる方針です。",
    "Our management policy and operating report outline how inventive experiences can become a sustainable creative practice.",
    "leadership/",
    "leadership"
  ],
  [
    "2026-11-22",
    "RELEASE",
    "SANA RADIOを公開",
    "SANA RADIO released",
    "人工言語SANAで音楽、ニュース、天気、深夜番組などを放送する架空のラジオ局です。",
    "An imaginary radio station broadcasting music, news, weather and late-night programs in the constructed SANA language.",
    "products/sana-radio/",
    "sana-radio"
  ],
  [
    "2026-11-22",
    "UPDATE",
    "HYPER HAIKUの俳句生成を改善",
    "HYPER HAIKU poetry generation refined",
    "季節を直接説明するのではなく、季語を用いた俳句を生成するよう改善しました。",
    "We refined haiku generation to express the seasons through seasonal words (kigo), rather than naming the seasons directly.",
    "products/hyper-haiku/",
    "hyper-haiku"
  ],
  [
    "2026-11-21",
    "RELEASE",
    "JFLATBADを公開",
    "JFLATBAD released",
    "ありえない発明を公報のような形式で検索・生成する、特許制度を題材にした創作作品です。",
    "A satirical creative work that searches and generates impossible inventions in the style of patent publications.",
    "products/jflatbad/",
    "jflatbad"
  ]
];
const root=document.querySelector('[data-news-list]');if(!root)return;
const archive=root.dataset.newsList==='archive';const base=archive?'../':'./';
const el=(tag,cls,txt)=>{const node=document.createElement(tag);if(cls)node.className=cls;if(txt!==undefined)node.textContent=txt;return node;};
const bilingual=(node,ja,en)=>{node.append(el('span','ja',ja),el('span','en',en));return node;};
news.slice().sort((a,b)=>b[0].localeCompare(a[0])).slice(0,archive?news.length:5).forEach((entry,i)=>{
 const [date,category,ja,en,bodyJa,bodyEn,url,slug]=entry;const id='news-'+date+'-'+slug;const item=el('article','news-row');item.id=id;
 const time=el('time','news-date',date.replaceAll('-','.'));time.dateTime=date;item.append(time,el('span','news-category',category));
 const content=el('div','news-content');const title=el(archive?'h2':'a','news-title');if(!archive)title.href='news/#'+id;bilingual(title,ja,en);content.append(title);
 if(archive){content.append(bilingual(el('p','news-description'),bodyJa,bodyEn));if(url){const link=el('a','news-related');link.href=base+url;bilingual(link,'関連ページを見る ↗','Related page ↗');content.append(link);}}
 item.append(content);root.append(item);
});
})();

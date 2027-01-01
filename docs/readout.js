// readout.js — 宇宙天気から、いまを読み解く（FT8・CW・SSB の3つのページで共通）JA1BBE
// 使い方：<div id="readout"></div><script src="readout.js"></script>
// ページ側で window.RD_MODE='SSB' などを決めておくと、4段目の言葉がそのモードになります。
(()=>{const root=document.getElementById('readout');if(!root)return;
const SW='https://services.swpc.noaa.gov/';
// 証明の材料：2026年11月6日～12月31日の FT8 の抜き取り。同じ時間帯（日本時間）の普段の値を 1 とした、届いた国の数の比。
// [比, 90％の範囲の下, 上, 抜き取りの数, 日数]。Kp の区分は 0〜1.4, 1.5〜2.4, 2.5〜3.4, 3.5〜4.4, 4.5以上
const PF={"TX_low_hi":[[1.02,0.99,1.05,1577,43],[0.96,0.92,0.99,960,49],[0.93,0.87,0.99,456,29],[0.96,0.87,1.05,129,11],[0.85,0.79,1.02,61,5]],"TX_low_lo":[[1.0,0.98,1.02,1868,43],[0.99,0.97,1.01,1109,49],[1.01,0.96,1.04,611,29],[1.02,0.96,1.07,165,11],[0.99,0.91,1.0,72,5]],"TX_mid_hi":[[1.02,0.95,1.08,1309,43],[1.06,1.0,1.12,803,48],[1.18,1.08,1.29,444,28],[0.95,0.83,1.09,134,10],[0.76,0.71,0.78,35,3]],"TX_mid_lo":[[1.01,0.97,1.04,1490,43],[1.01,0.98,1.04,895,48],[1.04,1.0,1.08,474,28],[0.97,0.91,1.04,140,10],[0.88,0.87,0.91,41,3]],"TX_hi_hi":[[1.04,0.95,1.14,991,39],[1.04,0.93,1.15,619,43],[1.11,0.91,1.38,352,24],[0.66,0.47,0.87,107,10],[null,0.38,1.75,23,2]],"TX_hi_lo":[[1.03,0.97,1.1,1237,42],[1.0,0.94,1.05,754,45],[1.03,0.96,1.12,422,25],[0.79,0.69,0.89,131,10],[null,0.74,1.06,29,2]],"RX_low_hi":[[1.07,1.03,1.1,1651,43],[0.99,0.95,1.02,996,49],[0.96,0.9,1.02,496,29],[0.95,0.83,1.07,138,11],[0.8,0.77,0.91,63,5]],"RX_low_lo":[[0.99,0.96,1.02,1868,43],[1.02,1.0,1.05,1109,49],[0.99,0.94,1.04,611,29],[1.07,0.99,1.14,165,11],[1.07,0.86,1.13,72,5]],"RX_mid_hi":[[1.02,0.93,1.1,1717,43],[1.11,1.02,1.23,1020,49],[1.18,1.05,1.31,557,29],[1.03,0.9,1.23,156,11],[1.14,0.69,1.21,60,5]],"RX_mid_lo":[[1.01,0.98,1.04,1868,43],[1.02,0.99,1.06,1109,49],[1.06,1.02,1.09,611,29],[1.03,0.97,1.1,165,11],[1.11,0.79,1.2,72,5]],"RX_hi_hi":[[1.05,0.93,1.17,946,42],[1.04,0.89,1.16,605,45],[1.04,0.85,1.26,267,25],[0.69,0.54,0.92,95,10],[null,0.42,1.0,18,2]],"RX_hi_lo":[[1.04,0.97,1.1,1326,42],[1.0,0.94,1.06,800,45],[1.08,0.99,1.18,437,25],[0.87,0.78,0.98,134,10],[0.88,0.76,1.26,32,2]]};
const css=`
#readout{--rk:#0d1420;margin:12px 0 16px;border:1px solid #3a3526;border-radius:12px;background:linear-gradient(180deg,#121a26,#111214);padding:16px 18px}
#readout h3{margin:0 0 4px;color:#d8b14a;font-size:1.15rem;display:flex;align-items:center;gap:8px;flex-wrap:wrap}
#readout .rk{display:inline-block;font-size:.7rem;font-weight:700;line-height:1;padding:3px 6px;border-radius:4px;color:#08170e;background:#6fcf97}
#readout .rk.p{color:#1a0b26;background:#c77dff}
#readout .rsub{color:#a6a6af;font-size:.86rem;margin:0 0 8px}
#rdW{position:relative;border-radius:10px;overflow:hidden;background:#05080f;border:1px solid #222a36}
#rdC{display:block;width:100%;aspect-ratio:1000/330}
#rdS{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px;margin:12px 0 0}
@media(max-width:820px){#rdS{grid-template-columns:minmax(0,1fr)}}
#rdS .st{background:#171b22;border:1px solid #2c2c31;border-left:4px solid #555;border-radius:8px;padding:8px 12px}
#rdS .st>b{display:block;font-size:.8rem;color:#a6a6af;font-weight:700}#rdS .st p strong{color:#fff}#rdS .st p{margin:2px 0 0;font-size:.95rem;line-height:1.6}
#rdS .l1{border-left-color:#2bb3a3}#rdS .l2{border-left-color:#7fd3c6}#rdS .l3{border-left-color:#e9c46a}#rdS .l4{border-left-color:#f08a4b}#rdS .l5{border-left-color:#e05555}
#readout details{margin-top:10px}#readout summary{cursor:pointer;color:#d8b14a;font-size:.92rem}
#readout .why p{margin:6px 0;font-size:.9rem;line-height:1.7}
#rdP .tabs{display:flex;flex-wrap:wrap;gap:6px;margin:8px 0}
#rdP button{font:inherit;font-size:.86rem;color:#ececec;background:#1e1e21;border:1px solid #55555d;border-radius:6px;padding:3px 10px;cursor:pointer}
#rdP button[aria-pressed=true]{background:#d8b14a;border-color:#d8b14a;color:#111;font-weight:700}
#rdP svg{width:100%;max-width:640px;height:auto;display:block}
#rdP .pt{font-size:.92rem;line-height:1.7;margin:6px 0}
#readout .fnr{color:#a6a6af;font-size:.82rem;margin:6px 0 0;line-height:1.6}
.rdg{margin:10px 0 16px;border:1px solid #d8b14a;border-radius:12px;background:rgba(216,177,74,.06);padding:14px 16px}
.rdg h2{margin:0 0 8px;font-size:1.12rem;color:#d8b14a}
.rdg ol{list-style:none;margin:0;padding:0;display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px}
@media(max-width:820px){.rdg ol{grid-template-columns:minmax(0,1fr)}}
.rdg li{position:relative;background:#16181d;border:1px solid #2c2c31;border-radius:10px;padding:10px 12px 10px 46px}
.rdg li .n{position:absolute;left:10px;top:10px;width:26px;height:26px;border-radius:50%;background:#d8b14a;color:#111;font-weight:700;display:grid;place-items:center}
.rdg li b{display:block;font-size:1rem;line-height:1.5}.rdg li span{display:block;font-size:.86rem;color:#b9b9c1;line-height:1.6;margin-top:2px}
.rdg li a{font-size:.84rem;color:#d8b14a}
@media(min-width:821px){.rdg li:not(:last-child)::after{content:"→";position:absolute;right:-12px;top:50%;transform:translateY(-50%);color:#d8b14a;font-weight:700;z-index:1}}
.rdg .wy{margin:12px 0 0;font-size:.92rem;line-height:1.75}.rdg .wy p{margin:4px 0}.rdg .mt{margin:10px 0 0;font-weight:700;color:#d8b14a}
#rdM{margin:12px 0 0;background:#141a22;border:1px solid #2c3a4a;border-left:4px solid #5fd3f3;border-radius:8px;padding:10px 14px}
#rdM .mh{font-size:.9rem;font-weight:700;color:#5fd3f3;display:flex;align-items:center;gap:6px;flex-wrap:wrap}
#rdM .mv{font-size:1.02rem;margin:4px 0 6px;line-height:1.6}#rdM .mv strong{font:700 1.5rem "JetBrains Mono",Consolas,monospace;color:#fff;margin-right:6px}
#rdMg svg{width:100%;max-width:760px;height:auto;display:block}
#rdH select{cursor:pointer}#rhG svg{width:100%;height:auto;display:block}
#rdH .tabs{display:flex;flex-wrap:wrap;gap:6px;margin:6px 0}#rdH .tabs b{font-size:.8rem;color:#a6a6af;align-self:center;min-width:5.5em}
#rdH button{font:inherit;font-size:.86rem;color:#ececec;background:#1e1e21;border:1px solid #55555d;border-radius:6px;padding:3px 10px;cursor:pointer}
#rdH button[aria-pressed=true]{background:#5fd3f3;border-color:#5fd3f3;color:#111;font-weight:700}
#rdA .tabs{display:flex;flex-wrap:wrap;gap:6px;margin:6px 0}#rdA .tabs b{font-size:.8rem;color:#a6a6af;align-self:center;min-width:5.5em}
#rdA button{font:inherit;font-size:.86rem;color:#ececec;background:#1e1e21;border:1px solid #55555d;border-radius:6px;padding:3px 10px;cursor:pointer}
#rdA button[aria-pressed=true]{background:#f4a261;border-color:#f4a261;color:#111;font-weight:700}
#rdA .agrid{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.5fr);gap:10px;margin-top:6px}@media(max-width:820px){#rdA .agrid{grid-template-columns:minmax(0,1fr)}}
#rdA svg{width:100%;height:auto;display:block}
#rdNG svg{width:100%;height:auto;display:block;max-width:900px}
#rdS{grid-template-columns:repeat(5,minmax(0,1fr))!important}@media(max-width:980px){#rdS{grid-template-columns:repeat(2,minmax(0,1fr))!important}}@media(max-width:560px){#rdS{grid-template-columns:minmax(0,1fr)!important}}`;
const st=document.createElement('style');st.textContent=css;document.head.appendChild(st);
root.innerHTML=`<h3>宇宙天気から、いまを読み解く<span class="rk">実測</span><span class="rk p">物理</span></h3>
<p class="rsub">太陽で起きたことが、太陽風に乗って地球に届き、磁気圏と電離層を変え、短波の通り道を変えます。目には見えないこの流れを、いまの値で描いています。</p>
<div id="rdW"><canvas id="rdC" role="img" aria-label="太陽から太陽風、地球の磁気圏、電離層、短波の経路までの流れを、いまの値で描いた図"></canvas></div>
<div id="rdS" aria-live="polite"><div class="st"><b>読み込み中…</b></div></div><div id="rdM" aria-live="polite"><div class="mh">② いまの電離層（電波で測った 1 ホップの MUF）<span class="rk">実測</span></div><div id="rdMv" class="mv">読み込み中…</div><div id="rdMg"></div>
<p class="fnr">日本の局の FT8 が、日本から 800〜3,500 km の相手（F 層で 1 回反射して届く距離）と届いている、いちばん高いバンドです。反射する点は日本から 400〜1,750 km の上空なので、日本の近くの電離層の濃さを、電波そのもので測ったことになります。20分ごとの抜き取り（PSK Reporter）から求め、点線は直近28日間の同じ時間帯の中央値（普段）です。10m より上は調べていないので、「28」は「28MHz 以上」の意味です。バンドの刻みでしか測れないことと、その時間に出ている局が少ないと低めに出ることにご注意ください。</p></div>
<details id="rdH" open><summary>打ち上げ角とホップを試す：1ホップ、2ホップで、どこまで届くか</summary>
<p class="pt" style="margin-top:8px">いまの電離層（上の実測）をもとに、選んだバンド・打ち上げ角・送信電力で、電波が何ホップで、どこまで届くかを描きます。打ち上げ角が高いほど 1 ホップは短くなり、高すぎると電離層を突き抜けます。届かない近い距離が「スキップゾーン」です。</p>
<div class="tabs" role="group" aria-label="バンド" id="rhB"></div>
<div class="tabs" role="group" aria-label="打ち上げ角" id="rhA"></div>
<div class="tabs" role="group" aria-label="送信電力" id="rhP"></div>
<div class="tabs"><label class="fnr" style="margin:0">時刻 <select id="rhT" style="font:inherit;background:#1e1e21;color:#ececec;border:1px solid #55555d;border-radius:6px;padding:2px 6px"></select></label></div>
<div id="rhG"></div><div id="rhX" class="pt"></div>
<p class="fnr">模式図です。高さは分かりやすいように大きく描いています（電離層の高さは 300 km、地球の半径は 6,371 km）。跳ね返る上限は「真上で跳ね返る上限（foF2）× 係数」で、係数は電波が電離層に当たる角度から求めました（セカントの法則）。foF2 は、上の 1 ホップの MUF を約 3,000 km の係数で割った推定です（MUF が「28MHz 以上」のときは、30MHz とおいて計算します）。届く強さは、自由空間の損失、地面での反射（1 回 2dB）、昼の D 層の吸収と、夜にも残る電離層の下のほうでの吸収（いずれも目安）、その他の損失 20dB、雑音（住宅地の人工雑音）から求め、アンテナは送受とも 3.5dBi としています。目安の値：FT8 −20dB、CW −15dB、SSB +12dB（声の平均がピークより 6dB 低いことを含む）。実際には、電離層の高さや濃さは経路の場所ごとに違い、この図のように同じではありません。</p></details>
<details id="rdA" open><summary>アンテナで何が変わるか：高く上げた八木と、地面に立てたバーチカルを比べる</summary>
<p class="pt" style="margin-top:8px">DX では、アンテナの利得そのものより、<b>狙う距離に必要な打ち上げ角で、どれだけ強く出ているか</b>が効きます。水平のアンテナは、地面で反射した電波と重なるので、打ち上げ角が「高さが波長の何倍か」で決まります。バーチカルは高さに関係なく低い角度に出ますが、地面の良し悪しで強さが大きく変わります。</p>
<div class="tabs" role="group" id="raB"></div><div class="tabs" role="group" id="raH"></div><div class="tabs" role="group" id="raG"></div><div class="tabs" role="group" id="raP"></div><div class="tabs" role="group" id="raD"></div>
<div class="agrid"><div id="raE"></div><div id="raS"></div></div><div id="raX" class="pt"></div>
<p class="fnr">模式の計算です。八木は 20m〜10m で 4 エレ（自由空間の利得 6dBi・上下の半値幅 約 60°）、40m 以下は水平ダイポール（2.15dBi）とし、地面での反射（フレネルの式）と重ねました。バーチカルは、地面に立てた 1/4 波長（ラジアルあり、地面の損失 1.5dB）で、同じく地面の反射を重ねています。40m 以下の水平ダイポールは、同じ高さに張った例です（低いバンドで水平のアンテナが低い角度を出すには、どれほどの高さが要るかを見るためのものです）。相手側のアンテナは 3.5dBi、電離層は上の「打ち上げ角とホップ」と同じ考え方（いまの実測の MUF、300 km の高さ、D 層の吸収は日本側の昼夜で目安）です。電離層を通ると偏波は回転して混ざるので、DX で効くのは偏波そのものより打ち上げ角です。</p></details>
<details class="why"><summary>なぜそうなるのか（物理の筋道）</summary>
<p><b>1. 太陽 → 太陽風。</b>太陽からは、いつも電気を帯びた粒の風（太陽風、ふだん秒速 300〜400km）が吹いています。コロナホールやコロナ質量放出（CME）があると、風は速く、濃くなります。フレアの X 線は光の速さで 8 分ほどで届き、昼側の電離層の下のほう（D 層）を一気に濃くして、短波を吸収します（デリンジャー現象）。</p>
<p><b>2. 太陽風 → 地球の磁気圏。</b>太陽風が運ぶ磁場が南向き（Bz がマイナス）だと、地球の磁場とつながって、エネルギーが磁気圏に流れ込みます。扉が開くようなものです。北向きのあいだは、扉はほぼ閉じています。Bt は南を向けられる磁場の大きさの上限で、Bt が大きいほど、南を向いたときの影響が大きくなります。乱れの大きさを 3 時間ごとにまとめた数が Kp です。</p>
<p><b>3. 磁気圏 → 電離層。</b>流れ込んだエネルギーは、極のまわりのオーロラ帯に降り注ぎます。オーロラ帯では電離層が乱れ、短波は吸収されたり、散らされたりします。乱れが強いほど、オーロラ帯は低い緯度まで広がります。乱れの始めには F 層の電子が増えて上のバンドが伸びる（正相）ことがあり、その後、減って弱まる（負相）ことが多いと言われています。</p>
<p><b>4. 電離層 → 短波の通り道。</b>日本から北米東部・欧州への経路は、北のオーロラ帯の近くを通ります。だから宇宙天気の影響を強く受けます。アジア・オセアニア・南米・アフリカへの経路は低い緯度を通るので、影響を受けにくくなります。同じ乱れでも、経路によって効き方が違うのが、宇宙天気を見るいちばんの意味です。</p>
<p><b>5. 季節と時間帯。</b>電離層をつくるのは太陽の光です。太陽が高い昼は F 層が濃くなって上のバンドが開き、同時に D 層が低いバンドを吸収します。夜は D 層が消えて低いバンドが通り、F 層が薄くなって上のバンドは閉じます。冬は夜が長く、夏は昼が長くなります。宇宙天気は、こうしてできた電離層を、さらに乱したり強めたりします。季節と時間帯は日々の運用で体験できるので、このページでは短く触れ、体験しにくい宇宙天気を詳しく描いています。</p></details>
<details id="rdN"><summary>低いバンドの「夜の窓」：北米の早開き、欧州・アフリカの遅開きは、なぜ起きるのか</summary>
<p class="pt" style="margin-top:8px">80m・40m のような低いバンドは、昼の D 層に吸収されるため、<b>経路の全体が夜になったとき</b>に遠くまで届きます。下の図は、きょうの日本時間で、各地が夜（太陽が地平線の下）になる時間を描いたものです。色の帯が、日本と相手の<b>両端がともに夜</b>になる時間です。</p>
<div id="rdNG"></div><p class="pt" id="rdNT"></p>
<div class="why"><p><b>北米の早開き（日本の夕方 18〜21時ごろ）。</b>北米は日本の東にあり、日本より 14〜17 時間遅れて一日が進みます。日本が日没を迎える冬の夕方、北米はすでに真夜中です。つまり、日本が暗くなった時点で経路の両端が夜になり、北米の日の出（ふだんの窓、日本時間 21〜23時ごろ）を待たずに開くことがあります。経路はアラスカやアリューシャンの近く、高い緯度を通るので、宇宙天気の影響も受けやすくなります。どんな日に起きやすいかは、前の日の Bz との関係を確かめているところです（予測 P13）。</p>
<p><b>欧州・アフリカの遅開き（日本の深夜）。</b>欧州とアフリカは日本の西にあり、一日が 7〜9 時間遅れて進みます。日本が暗くなっても、相手側はまだ昼で、経路の西の端が太陽に照らされています。相手側が暗くなって、ようやく両端が夜になるので、日本から見ると開くのが遅くなります。南アフリカは 12 月が夏で日が長く、日没が遅いため、日本時間の 2〜4 時ごろまで待つことになります。冬の欧州は日没が早いので、日本時間の 0 時ごろから開きます。</p>
<p><b>東と西で、同じ現象の見え方が違うだけです。</b>「両端が夜」という同じ条件が、東の相手では早く、西の相手では遅くそろいます。もし同じしくみなら、北米の早開きと欧州・アフリカの遅開きは、同じ夜にそろって起きやすいはずです。これも確かめているところです（予測 P14）。</p>
<p class="fnr">図は、各地の代表地点（日本は東京）で太陽が地平線の下にある時間です。実際には、経路の途中も暗くなっている必要があり、D 層は日没後しばらく残るので、窓は図より少し短くなります。</p></div></details>
<details id="rdP" open><summary>宇宙天気と電波の関係を、実データで確かめる</summary>
<p class="pt" style="margin-top:8px">日本の局が受信できた海外の国の数を、同じ時間帯の普段の値を 1 として、Kp の大きさで分けて比べました。1 より下なら、普段より届きにくかったことを表します。</p>
<div class="tabs" role="group" aria-label="バンド"><button data-rb="low">80・40m</button><button data-rb="mid">20・17m</button><button data-rb="hi">15～10m</button></div>
<div class="tabs" role="group" aria-label="向き"><button data-rd="RX">海外 → 日本</button><button data-rd="TX">日本 → 海外</button></div>
<div id="rdG"></div><p class="pt" id="rdT"></p>
<p class="fnr">PSK Reporter の FT8 の受信報告（20分ごとに8分間の抜き取り、2026年11月6日～12月31日、3,825回）と、NOAA の1時間ごとの Kp で調べました。高緯度の経路は北米・欧州（南欧を除く）、低い緯度の経路はアジア・オセアニア・南米・アフリカです。細い縦線は、日ごとに選び直して求めた 90％の範囲です。Kp 4.5 以上の日は 8 日だけで、数が少ないため、確かとは言えません。局の多さ（週末やコンテスト）の違いは除けていません。</p></details>`;

// ---- このサイトの読み方（3段）。ページの先頭に置く
const pick=a=>{for(const id of a){const e=document.getElementById(id);if(e)return'#'+id}return null};
const A1=pick(['s1','readout']),A2=pick(['s2','fm','mapbox','t1']),A3=pick(['s3','t3','target','t1']);
const gd=document.createElement('section');gd.className='rdg';gd.setAttribute('aria-label','このサイトの読み方');
gd.innerHTML=`<h2>このサイトの読み方：3つの段で、交信できるかを読み解く</h2><ol>
<li><span class="n">1</span><b>宇宙天気と、季節・時間帯が、電離層をつくる</b><span>太陽の光（紫外線・X 線）と太陽の高さが電離層をつくり、太陽風と地磁気の乱れがそれを乱します。</span>${A1?`<a href="${A1}">→ 宇宙天気から、いまを読み解く</a>`:''}</li>
<li><span class="n">2</span><b>電離層が、短波の通り道を決める</b><span>どの周波数が、どの方面へ通れるかは、電離層の状態で決まります。</span>${A2?`<a href="${A2}">→ いまの通り道（地図と方面）</a>`:''}</li>
<li><span class="n">3</span><b>アンテナ・電力・方位・モードで、交信できるかが決まる</b><span>通り道が開いていても、自分の信号が届く強さで乗らなければ交信はできません。</span>${A3?`<a href="${A3}">→ 自分の設備で届くか</a>`:''}</li></ol>
<div class="wy"><p><b>なぜ、この3段で読むのか。</b></p>
<p>・<b>交信できなかった理由を切り分けられるからです。</b>通り道が閉じていたのか（1・2段目）、通り道は開いていたのに信号が足りなかったのか、方位やモードが合っていなかったのか（3段目）。原因の段がわかれば、次に何を変えればよいかがわかります。</p>
<p>・<b>宇宙天気は、目に見えず、体験しにくいからです。</b>季節や時間帯の違いは、毎日の運用で体で覚えられます。しかし、太陽風や地磁気の乱れは、気づかないうちに通り道を変えます。太陽風は 1〜4 日かけて地球に届き、磁場が南を向けば数十分から数時間で効き始めます。1段目を読めれば、2段目の変化を先回りできます。</p>
<p>・<b>自分で変えられるのは、3段目だけだからです。</b>宇宙天気と電離層は変えられません。でも、それを知っていれば、バンド・時間・方位・電力・モードを、根拠をもって選べます。</p>
<p class="mt">データは示します。判断は貴方です。</p></div>`;
{const host=root.closest('.step')||root;host.parentNode.insertBefore(gd,host)}
const $=i=>document.getElementById(i);
let V={},tried=false,pb='low',pd='RX';
const J=async u=>{const r=await fetch(u,{cache:'no-store'});if(!r.ok)throw r.status;return r.json()};
function rt(d,k){const v=d.filter(r=>r&&r.active===true&&r[k]!=null).map(r=>[Date.parse(String(r.time_tag).replace(' ','T').replace(/Z?$/,'Z')),parseFloat(r[k])]).filter(x=>isFinite(x[0])&&isFinite(x[1]));if(!v.length)return null;const t=Math.max(...v.map(x=>x[0]));if(Date.now()-t>3*36e5)return null;const w=v.filter(x=>x[0]>t-18e5);return w.reduce((a,x)=>a+x[1],0)/w.length}
const aurN=()=>{try{if(typeof AUR!=='undefined'&&AUR&&AUR.nmax!=null)return AUR.nmax}catch(e){}try{if(typeof AURN!=='undefined'&&AURN!=null)return AURN}catch(e){}return null};
const xcls=f=>f==null?null:f>=1e-4?'X'+(f/1e-4).toFixed(1):f>=1e-5?'M'+(f/1e-5).toFixed(1):f>=1e-6?'C'+(f/1e-6).toFixed(1):f>=1e-7?'B'+(f/1e-7).toFixed(1):'A'+(f/1e-8).toFixed(1);
async function load(){const o={};
 await Promise.all([
  J(SW+'products/noaa-planetary-k-index.json').then(d=>{if(Array.isArray(d[0])){const h=d[0];d=d.slice(1).map(r=>Object.fromEntries(h.map((k,i)=>[k,r[i]])))}d=d.map(r=>[String(r.time_tag),parseFloat(r.Kp??r.kp)]).filter(x=>isFinite(x[1])).sort((a,b)=>a[0]<b[0]?-1:1);if(d.length)o.kp=d[d.length-1][1]}).catch(()=>{}),
  J(SW+'json/rtsw/rtsw_mag_1m.json').then(d=>{o.bz=rt(d,'bz_gsm');o.bt=rt(d,'bt')}).catch(()=>{}),
  J(SW+'json/rtsw/rtsw_wind_1m.json').then(d=>{o.sp=rt(d,'proton_speed');o.den=rt(d,'proton_density')}).catch(()=>{}),
  J(SW+'products/noaa-scales.json').then(d=>{const c=d['0']||{};for(const k of['R','S','G']){const s=(c[k]||{}).Scale;if(s!=null&&s!=='')o[k]=parseInt(s)}}).catch(()=>{}),
  J(SW+'products/10cm-flux-30-day.json').then(d=>{const r=d.filter(x=>x&&x.flux!=null);if(r.length)o.sfi=Math.round(parseFloat(r[r.length-1].flux))}).catch(()=>{}),
  J(SW+'json/goes/primary/xrays-6-hour.json').then(d=>{const r=d.filter(x=>x&&x.energy==='0.1-0.8nm'&&x.flux!=null);if(r.length){const t=Date.parse(r[r.length-1].time_tag);if(Date.now()-t<36e5)o.xr=parseFloat(r[r.length-1].flux)}}).catch(()=>{})]);
 V=o;tried=true;text();graph()}

const sunEl=()=>{const t=Date.now(),d=new Date(t),n=(t-Date.UTC(d.getUTCFullYear(),0,0))/864e5,g=2*Math.PI*(n-81)/365,h=d.getUTCHours()+d.getUTCMinutes()/60,eq=9.87*Math.sin(2*g)-7.53*Math.cos(g)-1.5*Math.sin(g),dec=23.44*Math.sin(g)*Math.PI/180,ha=((h+eq/60-12)*15+139.7)*Math.PI/180,la=35.7*Math.PI/180;return Math.asin(Math.sin(la)*Math.sin(dec)+Math.cos(la)*Math.cos(dec)*Math.cos(ha))*180/Math.PI};
function seasonTxt(){const e=sunEl(),mo=new Date(Date.now()+9*36e5).getUTCMonth()+1,a=[];
 a.push(e>10?`いま日本は昼（太陽の高さ ${Math.round(e)}°）。紫外線で F 層が濃くなり上のバンドが開きやすい一方、D 層が低いバンドを吸収します。`:e>-6?`いま日本は朝夕の境目（太陽の高さ ${Math.round(e)}°）。D 層が薄く、低いバンドで遠くへ届きやすい時間です（グレイライン）。`:`いま日本は夜。D 層が消えて低いバンドが通りやすく、F 層が薄くなって上のバンドは閉じていきます。`);
 a.push([12,1,2].includes(mo)?'冬は夜が長く、低いバンドが活躍する季節です。':[6,7,8].includes(mo)?'夏は昼が長く、雷の雑音が多い季節です。':'春分・秋分のころは、南北の経路が開きやすい季節です。');
 const jh=new Date(Date.now()+9*36e5).getUTCHours();if(jh>=17&&jh<22)a.push('いまは北米の早開きが起きることのある時間帯です（下の「夜の窓」）。');else if(jh>=0&&jh<5)a.push('いまは欧州・アフリカの遅開きの時間帯です（下の「夜の窓」）。');
 return[e>10?2:1,a.join('')]}

const elAt=(la0,lo0,t)=>{const d=new Date(t),n=(t-Date.UTC(d.getUTCFullYear(),0,0))/864e5,g=2*Math.PI*(n-81)/365,h=d.getUTCHours()+d.getUTCMinutes()/60,eq=9.87*Math.sin(2*g)-7.53*Math.cos(g)-1.5*Math.sin(g),dec=23.44*Math.sin(g)*Math.PI/180,ha=((h+eq/60-12)*15+lo0)*Math.PI/180,la=la0*Math.PI/180;return Math.asin(Math.sin(la)*Math.sin(dec)+Math.cos(la)*Math.cos(dec)*Math.cos(ha))*180/Math.PI};
const NL=[['日本（東京）',35.7,139.7],['北米東部',40,-77],['北米西部',40,-120],['西欧',50,5],['南アフリカ',-26,28]];
const NP=[[1,'北米東部の窓','#f4a261'],[2,'北米西部の窓','#f4a261'],[3,'西欧の窓','#90be6d'],[4,'南アフリカの窓','#e9c46a']];
function nightWin(){const now=Date.now(),j=new Date(now+9*36e5),st=Date.UTC(j.getUTCFullYear(),j.getUTCMonth(),j.getUTCDate(),12)-9*36e5-(j.getUTCHours()<12?864e5:0),N=144,dk=NL.map(L=>{const a=[];for(let i=0;i<N;i++)a.push(elAt(L[1],L[2],st+i*6e5)<0);return a});
 const W=900,x0=118,x1=W-12,rh=22,X=i=>x0+i/N*(x1-x0),rows=NL.length+NP.length,Ht=34+rows*rh+30;let g='';
 for(let hh=0;hh<=24;hh+=3){const x=x0+hh/24*(x1-x0);g+=`<line x1="${x}" x2="${x}" y1="22" y2="${Ht-26}" stroke="#2c2c31"/><text x="${x}" y="${Ht-10}" fill="#a6a6af" font-size="12" text-anchor="middle">${(12+hh)%24}時</text>`}
 const bar=(r,arr,c,op)=>{let o='',s0=-1;for(let i=0;i<=N;i++){const v=i<N&&arr[i];if(v&&s0<0)s0=i;if(!v&&s0>=0){o+=`<rect x="${X(s0)}" y="${28+r*rh}" width="${X(i)-X(s0)}" height="${rh-7}" rx="3" fill="${c}" opacity="${op}"/>`;s0=-1}}return o};
 NL.forEach((L,r)=>{g+=`<text x="${x0-8}" y="${28+r*rh+12}" fill="#ececec" font-size="12.5" text-anchor="end">${L[0]}</text>`+bar(r,dk[r],'#3b5b8a',.9)});
 const txt=[];NP.forEach((p,k)=>{const r=NL.length+k,a=dk[0].map((v,i)=>v&&dk[p[0]][i]);g+=`<text x="${x0-8}" y="${28+r*rh+12}" fill="${p[2]}" font-size="12.5" text-anchor="end">${p[1]}</text>`+bar(r,a,p[2],.95);
  const f=i=>{const d=new Date(st+i*6e5+9*36e5);return d.getUTCHours()+':'+String(d.getUTCMinutes()).padStart(2,'0')},sg=[];let s0=-1;for(let i=0;i<=N;i++){const v=i<N&&a[i];if(v&&s0<0)s0=i;if(!v&&s0>=0){if(i-s0>=3)sg.push(`${f(s0)}〜${f(i)}`);s0=-1}}if(sg.length)txt.push(`${p[1].replace('の窓','')} ${sg.join('・')}`)});
 const ni=Math.round((now-st)/6e5);if(ni>=0&&ni<N)g+=`<line x1="${X(ni)}" x2="${X(ni)}" y1="20" y2="${Ht-26}" stroke="#ff3b3b" stroke-width="2"/><text x="${X(ni)}" y="14" fill="#ff7b7b" font-size="12" text-anchor="middle">いま</text>`;
 g+=`<text x="${x0}" y="14" fill="#a6a6af" font-size="12">青＝夜（太陽が地平線の下）　色の帯＝日本と相手の両端が夜</text>`;
 $('rdNG').innerHTML=`<svg viewBox="0 0 ${W} ${Ht}" role="img" aria-label="日本時間で各地が夜になる時間と、両端が夜になる窓">${g}</svg>`;
 $('rdNT').textContent=txt.length?`きょうの両端が夜の窓（日本時間）：${txt.join('、')}。`:''}

// ---- 電波で測った 1 ホップの MUF（propagation の now.json）
let MU=null;const BN={7:'40m',10:'30m',14:'20m',18:'17m',21:'15m',24:'12m',28:'10m'};
async function mufLoad(){try{const r=await fetch('https://raw.githubusercontent.com/ja1bbe/propagation/main/data/summary/now.json',{cache:'no-store'});if(!r.ok)throw 0;const d=await r.json();MU=d.muf1||null;MU&&(MU.gen=d.generated)}catch(e){MU=null}mufDraw();hopDraw();antDraw();text()}
function mufDraw(){const v=$('rdMv'),gh=$('rdMg');if(!v)return;if(!MU){v.textContent='まだ値がありません（記録は 2027年1月1日から）。';gh.innerHTML='';return}
 const st=MU.sid,t=Date.UTC(+st.slice(0,4),st.slice(4,6)-1,+st.slice(6,8),+st.slice(8,10),+st.slice(10,12)),jt=new Date(t+9*36e5),h=jt.getUTCHours(),usual=MU.median_hour[h],m=MU.mhz;
 const old=Date.now()-t>70*6e4,fm=x=>x>=28?'28MHz 以上':x>0?x+'MHz':'判定できず',bn=x=>x>=28?'10m まで開いている':x>0?`${BN[x]} まで開いている`:'',
  stt=MU.state=='high'?'普段より高い：電離層が普段より濃い（正相の可能性）':MU.state=='low'?'普段より低い：電離層が普段より薄い（負相の可能性）':MU.state=='normal'?'普段どおり':'普段の値の記録がまだ足りません';
 v.innerHTML=`<strong>${fm(m)}</strong>${bn(m)}（${String(h).padStart(2,'0')}:${String(jt.getUTCMinutes()).padStart(2,'0')} の抜き取り）<br>この時間の普段は ${usual==null?'―':fm(usual)}。直近1時間は <b>${stt}</b>。${old?'<br><span style="color:#f08a4b">最新の抜き取りが 1 時間以上前です。</span>':''}`;
 // 24時間の図（日本時間）
 const W=760,H=200,x0=46,x1=W-10,y0=26,y1=H-30,L=[7,10,14,18,21,24,28],Y=f=>{const i=L.indexOf(f);return i<0?y1+8:y1-i*(y1-y0)/(L.length-1)},t0=Date.now()-24*36e5,X=tt=>x0+(tt-t0)/(24*36e5)*(x1-x0);let g='';
 L.forEach(f=>g+=`<line x1="${x0}" x2="${x1}" y1="${Y(f)}" y2="${Y(f)}" stroke="#2c2c31"/><text x="${x0-6}" y="${Y(f)+4}" fill="#a6a6af" font-size="11" text-anchor="end">${BN[f]}</text>`);
 for(let k=0;k<=24;k+=3){const tt=t0+k*36e5,hh=new Date(tt+9*36e5).getUTCHours();g+=`<text x="${X(tt)}" y="${H-10}" fill="#a6a6af" font-size="11" text-anchor="middle">${hh}時</text>`}
 let p='';for(let k=0;k<=24*4;k++){const tt=t0+k*9e5,hh=new Date(tt+9*36e5).getUTCHours(),u=MU.median_hour[hh];if(u==null||!u)continue;p+=(p?'L':'M')+X(tt).toFixed(1)+' '+Y(u).toFixed(1)}
 g+=`<path d="${p}" fill="none" stroke="#e9c46a" stroke-width="1.6" stroke-dasharray="5 4"/>`;
 (MU.recent||[]).forEach(([k,f])=>{const tt=Date.UTC(+k.slice(0,4),k.slice(4,6)-1,+k.slice(6,8),+k.slice(8,10),+k.slice(10,12));if(tt<t0)return;g+=`<circle cx="${X(tt).toFixed(1)}" cy="${Y(f).toFixed(1)}" r="3.6" fill="${f?'#5fd3f3':'#555'}"/>`});
 g+=`<text x="${x1}" y="12" fill="#e9c46a" font-size="11" text-anchor="end">点線＝普段（28日間の中央値）　点＝実測</text>`;
 gh.innerHTML=`<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="直近24時間の、電波で測った1ホップのMUF">${g}</svg>`}

// ---- 打ち上げ角とホップ（セカントの法則による模式図）
const HB=[['160m',1.83],['80m',3.5],['40m',7],['30m',10.1],['20m',14],['17m',18.1],['15m',21],['12m',24.9],['10m',28]],HA=[3,5,10,15,20,30,45,60,80],HP=[50,100,200,500,1000];
let hb='40m',ha=10,hp=500,ht='now';
const ER=6371,HF=300,HD=90;
const geo=(d)=>{const D=d*Math.PI/180,sf=ER*Math.cos(D)/(ER+HF),ph=Math.asin(Math.min(1,sf)),be=Math.PI/2-D-ph,s1=Math.sqrt(ER*ER+(ER+HF)**2-2*ER*(ER+HF)*Math.cos(be));return{ph,be,km:2*be*ER,s:s1,sec:1/Math.cos(ph),secD:1/Math.cos(Math.asin(Math.min(1,ER*Math.cos(D)/(ER+HD))))}};
const M3000=(()=>{let b=null;for(let d=.1;d<60;d+=.05){const g=geo(d);if(!b||Math.abs(g.km-3000)<Math.abs(b.km-3000))b=g}return b.sec})();
function hopCalc(){const f=HB.find(x=>x[0]==hb)[1],jnow=new Date(Date.now()+9*36e5),H=ht=='now'?jnow.getUTCHours():+ht;
 let muf=null,src='';if(MU){if(ht=='now'&&MU.mhz){muf=MU.mhz;src='いまの実測'}else{const u=MU.median_hour[H];if(u){muf=u;src=`${H}時台の普段（28日間の中央値）`}}}
 if(!muf){muf=elAt(35.7,139.7,Date.now())>0?21:10;src='記録がないため仮の値'}
 const cap=muf>=28,fo=(cap?30:muf)/M3000;
 // 日本側の太陽の高さ（D 層の吸収の目安）
 const tt=ht=='now'?Date.now():(()=>{const d0=new Date(Date.now()+9*36e5);return Date.UTC(d0.getUTCFullYear(),d0.getUTCMonth(),d0.getUTCDate(),H,30)-9*36e5})(),el=elAt(35.7,139.7,tt),day=Math.pow(Math.max(0,Math.sin(el*Math.PI/180)),.7);
 const g=geo(ha),mufA=fo*g.sec,refl=f<=mufA;
 // スキップの距離（この周波数で跳ね返る、いちばん近い距離）
 let skip=0,closed=false;if(f>fo){const phc=Math.acos(fo/f),cd=(ER+HF)*Math.sin(phc)/ER;if(cd>=1)closed=true;else{const dc=Math.acos(cd)*180/Math.PI;skip=geo(dc).km}}
 // 届く強さ（ホップごと）
 const Fa=Math.max(72.5-27.7*Math.log10(f),52-23*Math.log10(f)),N=-170+Fa,P=10*Math.log10(hp),Ah=(day*350+8)/((f+1.4)**2)*g.secD,hops=[];
 if(refl){for(let n=1;n*g.km<=20100&&n<=40;n++){const L=32.45+20*Math.log10(f)+20*Math.log10(2*n*g.s),S=P+7-L-2*(n-1)-Ah*n-20-N;hops.push({n,km:n*g.km,S});if(S<-20)break}}
 return{f,H,muf,cap,src,fo,g,mufA,refl,skip,closed,day,el,hops,Ah,N}}
function hopDraw(){const bx=$('rhB');if(!bx)return;
 bx.innerHTML='<b>バンド</b>'+HB.map(x=>`<button data-hb="${x[0]}" aria-pressed="${x[0]==hb}">${x[0]}</button>`).join('');
 $('rhA').innerHTML='<b>打ち上げ角</b>'+HA.map(x=>`<button data-ha="${x}" aria-pressed="${x==ha}">${x}°</button>`).join('');
 $('rhP').innerHTML='<b>送信電力</b>'+HP.map(x=>`<button data-hp="${x}" aria-pressed="${x==hp}">${x>=1000?'1kW':x+'W'}</button>`).join('');
 const sel=$('rhT');if(!sel.options.length){sel.innerHTML='<option value="now">いま</option>'+[...Array(24).keys()].map(h=>`<option value="${h}">${h}時（普段）</option>`).join('');sel.onchange=()=>{ht=sel.value;hopDraw();antDraw()}}
 const c=hopCalc(),W=900,Hh=300,x0=14,x1=W-14,DM=Math.max(12000,Math.min(20000,(c.hops.length?c.hops[c.hops.length-1].km:0)+500)),X=d=>x0+d/DM*(x1-x0),YG=d=>236-50*(1-((2*d/DM)-1)**2),ZL=118,YL=d=>YG(d)-ZL,YD=d=>YG(d)-38;
 let g='';
 // 空と電離層
 let p='';for(let d=0;d<=DM;d+=DM/60)p+=(p?'L':'M')+X(d).toFixed(1)+' '+YL(d).toFixed(1);g+=`<path d="${p}" fill="none" stroke="#c77dff" stroke-width="10" opacity=".28"/><path d="${p}" fill="none" stroke="#c77dff" stroke-width="1.2" opacity=".8"/>`;
 g+=`<text x="${X(DM*.02)}" y="${YL(DM*.02)-10}" fill="#d9b3ff" font-size="12">F 層（高さ 300 km）　foF2 ≈ ${c.fo.toFixed(1)}MHz${c.cap?' 以上':''}</text>`;
 if(c.day>.05){let q='';for(let d=0;d<=DM*.35;d+=DM/60)q+=(q?'L':'M')+X(d).toFixed(1)+' '+YD(d).toFixed(1);g+=`<path d="${q}" fill="none" stroke="#f4a261" stroke-width="6" opacity="${(.15+c.day*.5).toFixed(2)}"/><text x="${X(DM*.2)}" y="${YD(DM*.2)-7}" fill="#f4a261" font-size="11">D 層（昼。低いバンドを吸収）</text>`}
 // 地面
 let gr='';for(let d=0;d<=DM;d+=DM/60)gr+=(gr?'L':'M')+X(d).toFixed(1)+' '+YG(d).toFixed(1);g+=`<path d="${gr}L${x1} ${Hh}L${x0} ${Hh}Z" fill="#1d2e22"/><path d="${gr}" fill="none" stroke="#5a8a62" stroke-width="2"/>`;
 // スキップゾーン
 if(c.skip>60&&!c.closed){let z='';for(let d=60;d<=Math.min(c.skip,DM);d+=Math.max(20,c.skip/30))z+=(z?'L':'M')+X(d).toFixed(1)+' '+(YG(d)+1).toFixed(1);g+=`<path d="${z}" fill="none" stroke="#e05555" stroke-width="7" opacity=".75"/><text x="${x0+4}" y="${Hh-22}" fill="#ff8a8a" font-size="12">赤い帯＝スキップゾーン（約 ${(Math.round(c.skip/10)*10).toLocaleString()} km より近くは届かない）</text>`}
 // 光線
 if(c.refl){let q=`M${X(0)} ${YG(0)}`;c.hops.forEach((h,i)=>{const d0=(h.n-1)*c.g.km,dm=d0+c.g.km/2;if(dm>DM)return;q+=`L${X(dm).toFixed(1)} ${YL(dm).toFixed(1)}L${X(Math.min(h.km,DM)).toFixed(1)} ${YG(Math.min(h.km,DM)).toFixed(1)}`});g+=`<path d="${q}" fill="none" stroke="#ffd27a" stroke-width="2.4"/>`;
  c.hops.forEach(h=>{if(h.km>DM)return;const ok=h.S>=-20,col=h.S>=12?'#9be36d':h.S>=-15?'#5fd3f3':h.S>=-20?'#e9c46a':'#e05555',x=X(h.km),y=YG(h.km);g+=`<circle cx="${x}" cy="${y}" r="5" fill="${col}" stroke="#111"/><text x="${x}" y="${y+18}" fill="${col}" font-size="11" text-anchor="middle">${h.n}ホップ</text><text x="${x}" y="${y+31}" fill="#dfe6ea" font-size="10.5" text-anchor="middle">${Math.round(h.km/100)*100}km</text><text x="${x}" y="${y+43}" fill="${col}" font-size="10.5" text-anchor="middle">${ok?(h.S>0?'+':'')+Math.round(h.S)+'dB':'届かない'}</text>`})}
 else{const dm=c.g.km/2;g+=`<path d="M${X(0)} ${YG(0)}L${X(dm)} ${YL(dm)}" stroke="#ffd27a" stroke-width="2.4"/><path d="M${X(dm)} ${YL(dm)}L${X(dm*1.5)} 8" stroke="#ffd27a" stroke-width="2" stroke-dasharray="5 5" opacity=".7"/><text x="${X(dm*1.5)+8}" y="22" fill="#ffd27a" font-size="12">電離層を突き抜けて、宇宙へ</text>`}
 g+=`<circle cx="${X(0)}" cy="${YG(0)}" r="5" fill="#ff3b3b"/><text x="${X(0)}" y="${YG(0)-10}" fill="#ffe08a" font-size="12">日本（${ha}°）</text>`;
 // 距離の目盛りと地域
 const RG=[[1000,'国内・韓国'],[2500,'中国・台湾'],[5000,'東南アジア'],[8000,'豪州・北米西部'],[9500,'欧州'],[11000,'北米東部'],[17500,'南米']];
 RG.forEach(([d,t])=>{if(d>DM)return;g+=`<text x="${X(d)}" y="${Hh-6}" fill="#8a94a0" font-size="10.5" text-anchor="middle">${t}</text>`});
 $('rhG').innerHTML=`<svg viewBox="0 0 ${W} ${Hh}" role="img" aria-label="打ち上げ角とホップの模式図">${g}</svg>`;
 // 文
 const t=[];t.push(`電離層：${c.src}の 1 ホップの MUF ${c.muf}MHz${c.cap?' 以上':''}から、真上で跳ね返る上限 foF2 を約 ${c.fo.toFixed(1)}MHz${c.cap?' 以上':''}と推定しました。`);
 if(c.closed)t.push(`<b>${hb}（${c.f}MHz）は、${ht=='now'?'いま':'この時刻'}はどの打ち上げ角でも電離層を突き抜けます</b>。このバンドは閉じています。`);
 else if(!c.refl)t.push(`<b>${ha}° では高すぎて、${hb} は突き抜けます</b>（この角度で跳ね返る上限は ${c.mufA.toFixed(1)}MHz）。角度を下げてみてください。`);
 else{const last=c.hops.filter(h=>h.S>=-20).pop();t.push(`${ha}° で出すと、1 ホップは約 ${Math.round(c.g.km/100)*100} km。${last?`${hb}・${hp>=1000?'1kW':hp+'W'} では、${last.n} ホップ・約 ${(Math.round(last.km/100)*100).toLocaleString()} km${last.km>=19000?'（地球のほぼ裏側）':''}まで FT8 で届く強さです（この角度で跳ね返る上限は ${c.mufA.toFixed(1)}MHz）。`:'1 ホップ目から、FT8 でも届く強さに足りません。'}`)}
 if(!c.closed)t.push(c.skip>60?`<b>スキップゾーン</b>：${hb} は約 ${Math.round(c.skip/10)*10} km より近くへは、どの角度でも跳ね返りません。近い国内が聞こえなくなるのはこのためです。`:(c.refl&&!c.hops.some(h=>h.S>=-20)?`${hb} は電離層では跳ね返りますが、${c.day>.05?'昼の D 層の吸収で弱まり、':''}届く強さに足りません。`:`${hb} は${ht=='now'?'いま':'この時刻'}真上でも跳ね返るので、スキップゾーンはなく、国内にも届きます（低い角度は遠くへ、高い角度は近くへ）。`));
 if(c.day>.05&&c.f<12)t.push(`日本側は昼なので、D 層が ${hb} を 1 ホップあたり約 ${Math.round(c.Ah)}dB 吸収しています（目安）。`);
 if(hb=='160m')t.push('160m は、この図の考え方がいちばん当てはまりにくいバンドです。夜でも電離層の下のほうで吸収を受け、地球の磁場の影響（電子のジャイロ周波数 約 1.4MHz に近いこと）で、偏波によって吸収のされ方が大きく変わります。地上波も遠くまで届きます。図の値は、ごく大まかな目安としてご覧ください。');
 $('rhX').innerHTML=t.join('<br>')}
root.addEventListener('click',e=>{const b=e.target.closest('#rdH button');if(!b)return;if(b.dataset.hb)hb=b.dataset.hb;if(b.dataset.ha)ha=+b.dataset.ha;if(b.dataset.hp)hp=+b.dataset.hp;hopDraw()});

// ---- アンテナの比較（水平の八木 と 1/4 波長のバーチカル）
const AB=[['160m',1.83],['80m',3.5],['40m',7],['30m',10.1],['20m',14],['17m',18.1],['15m',21],['12m',24.9],['10m',28]],AH=[10,15,20,30],AG={sea:['海の近く',80,5],avg:['普通の陸地',13,.005],dry:['乾いた地面・市街地',5,.001]},AD=[2000,5000,8000,10000,15000];
let ab='20m',ah=20,ag='avg',ap=500,ad=10000;
// 複素数の小道具
const cx=(r,i)=>({r,i}),cadd=(a,b)=>cx(a.r+b.r,a.i+b.i),csub=(a,b)=>cx(a.r-b.r,a.i-b.i),cmul=(a,b)=>cx(a.r*b.r-a.i*b.i,a.r*b.i+a.i*b.r),cdiv=(a,b)=>{const d=b.r*b.r+b.i*b.i;return cx((a.r*b.r+a.i*b.i)/d,(a.i*b.r-a.r*b.i)/d)},cabs=a=>Math.hypot(a.r,a.i),csqrt=a=>{const m=cabs(a),r=Math.sqrt((m+a.r)/2),i=Math.sign(a.i||1)*Math.sqrt(Math.max(0,(m-a.r)/2));return cx(r,i)},cexp=t=>cx(Math.cos(t),Math.sin(t));
const isYagi=f=>f>=13;
function gains(f,dl){const lam=300/f,G=AG[ag],ec=cx(G[1],-60*G[2]*lam),D=dl*Math.PI/180,sn=Math.sin(D),cs=Math.cos(D),rt=csqrt(csub(ec,cx(cs*cs,0))),S=cx(sn,0);
 const Gh=cdiv(csub(S,rt),cadd(S,rt)),Gv=cdiv(csub(cmul(ec,S),rt),cadd(cmul(ec,S),rt)),k=2*Math.PI/lam;
 const afh=cabs(cadd(cx(1,0),cmul(Gh,cexp(-2*k*ah*sn)))),yg=isYagi(f),yag=(yg?6+10*Math.log10(Math.max(1e-6,Math.pow(cs,4.8))):2.15)+20*Math.log10(Math.max(1e-4,afh));
 const el=Math.abs(Math.cos(Math.PI/2*sn)/Math.max(1e-3,cs)),afv=cabs(cadd(cx(1,0),cmul(Gv,cexp(-2*k*(lam/8)*sn)))),ver=2.15+20*Math.log10(Math.max(1e-4,el*afv))-3-1.5;
 return[yag,ver]}
const HT=(()=>{const t=[];for(let d=.5;d<=89;d+=.25)t.push([d,geo(d).km]);return t})();
const angFor=km=>{for(let i=1;i<HT.length;i++){if(HT[i][1]<=km){const a=HT[i-1],b=HT[i];return b[0]-(km-b[1])/(a[1]-b[1])*(b[0]-a[0])}}return 89};
function antEnv(){const jnow=new Date(Date.now()+9*36e5),H=ht=='now'?jnow.getUTCHours():+ht;let muf=null;if(MU){muf=ht=='now'&&MU.mhz?MU.mhz:MU.median_hour[H]||null}if(!muf)muf=elAt(35.7,139.7,Date.now())>0?21:10;
 const tt=ht=='now'?Date.now():(()=>{const d0=new Date(Date.now()+9*36e5);return Date.UTC(d0.getUTCFullYear(),d0.getUTCMonth(),d0.getUTCDate(),H,30)-9*36e5})(),el=elAt(35.7,139.7,tt);
 return{fo:(muf>=28?30:muf)/M3000,day:Math.pow(Math.max(0,Math.sin(el*Math.PI/180)),.7),H}}
function antPath(f,D,E){// 距離 D に届くいちばん少ないホップ数と、そのときの打ち上げ角
 for(let n=1;n<=12;n++){const dl=angFor(D/n);if(dl<3)continue;const g=geo(dl);if(f>E.fo*g.sec)return null;const Fa=Math.max(72.5-27.7*Math.log10(f),52-23*Math.log10(f)),N=-170+Fa,L=32.45+20*Math.log10(f)+20*Math.log10(2*n*g.s),Ah=(E.day*350+8)/((f+1.4)**2)*g.secD,base=10*Math.log10(ap)+3.5-L-2*(n-1)-Ah*n-20-N,[gy,gv]=gains(f,dl);return{n,dl,gy,gv,sy:base+gy,sv:base+gv}}return null}
function antDraw(){if(!$('raB'))return;const bt=(id,lab,arr,cur,key,fmt)=>{$(id).innerHTML=`<b>${lab}</b>`+arr.map(x=>{const v=Array.isArray(x)?x[0]:x;return`<button data-${key}="${v}" aria-pressed="${v==cur}">${fmt?fmt(x):v}</button>`}).join('')};
 bt('raB','バンド',AB,ab,'ab');bt('raH','八木の高さ',AH,ah,'ah',x=>x+' m');$('raG').innerHTML='<b>地面</b>'+Object.entries(AG).map(([k,v])=>`<button data-ag="${k}" aria-pressed="${k==ag}">${v[0]}</button>`).join('');bt('raP','送信電力',HP,ap,'ap',x=>x>=1000?'1kW':x+'W');bt('raD','相手の距離',AD,ad,'ad',x=>x.toLocaleString()+' km');
 const f=AB.find(x=>x[0]==ab)[1],E=antEnv(),lam=300/f,pt=antPath(f,ad,E);
 // 図1：打ち上げ角ごとの強さ（縦の断面）
 const W=340,H=250,cx0=30,cy0=H-30,R0=190,rr=g=>Math.max(0,(g+15)/30)*R0,P=(dl,g)=>[cx0+rr(g)*Math.cos(dl*Math.PI/180),cy0-rr(g)*Math.sin(dl*Math.PI/180)];let g='';
 for(const v of[-10,0,10])g+=`<path d="M${cx0+rr(v)} ${cy0} A${rr(v)} ${rr(v)} 0 0 0 ${cx0} ${cy0-rr(v)}" fill="none" stroke="#2c2c31"/><text x="${cx0+rr(v)}" y="${cy0+14}" fill="#8a94a0" font-size="10" text-anchor="middle">${v}dBi</text>`;
 for(const d of[15,30,45,60,75])g+=`<line x1="${cx0}" y1="${cy0}" x2="${P(d,15)[0]}" y2="${P(d,15)[1]}" stroke="#2c2c31"/><text x="${P(d,16.5)[0]}" y="${P(d,16.5)[1]}" fill="#8a94a0" font-size="10" text-anchor="middle">${d}°</text>`;
 let py='',pv='';for(let d=0;d<=90;d+=1){const[a,b]=gains(f,Math.max(.3,d));const q=P(d,a),r=P(d,b);py+=(py?'L':'M')+q[0].toFixed(1)+' '+q[1].toFixed(1);pv+=(pv?'L':'M')+r[0].toFixed(1)+' '+r[1].toFixed(1)}
 g+=`<path d="${pv}" fill="none" stroke="#5fd3f3" stroke-width="2.4"/><path d="${py}" fill="none" stroke="#f4a261" stroke-width="2.4"/>`;
 if(pt){const q=P(pt.dl,15);g+=`<line x1="${cx0}" y1="${cy0}" x2="${q[0]}" y2="${q[1]}" stroke="#fff" stroke-dasharray="4 4"/><text x="${q[0]+4}" y="${q[1]-4}" fill="#fff" font-size="11">${Math.round(pt.dl)}°（${ad.toLocaleString()} km）</text>`}
 g+=`<line x1="${cx0}" y1="${cy0}" x2="${cx0+R0+10}" y2="${cy0}" stroke="#5a8a62" stroke-width="2"/><text x="${W-4}" y="14" fill="#f4a261" font-size="11.5" text-anchor="end">${isYagi(f)?'4エレ八木':'水平ダイポール'} ${ah}m 高（${(ah/lam).toFixed(2)} 波長）</text><text x="${W-4}" y="30" fill="#5fd3f3" font-size="11.5" text-anchor="end">1/4λ バーチカル</text>`;
 $('raE').innerHTML=`<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="打ち上げ角ごとのアンテナの強さ">${g}</svg>`;
 // 図2：距離ごとの届く強さ
 const W2=520,H2=250,x0=40,x1=W2-10,y0=14,y1=H2-34,X=d=>x0+d/20000*(x1-x0),Y=v=>y1-(Math.max(-40,Math.min(40,v))+40)/80*(y1-y0);let h='';
 for(const v of[-20,0,20])h+=`<line x1="${x0}" x2="${x1}" y1="${Y(v)}" y2="${Y(v)}" stroke="#2c2c31"/><text x="${x0-4}" y="${Y(v)+4}" fill="#8a94a0" font-size="10" text-anchor="end">${v}</text>`;
 for(const[v,t,c]of[[-20,'FT8','#e9c46a'],[-15,'CW','#5fd3f3'],[12,'SSB','#9be36d']])h+=`<line x1="${x0}" x2="${x1}" y1="${Y(v)}" y2="${Y(v)}" stroke="${c}" stroke-dasharray="3 4" opacity=".7"/><text x="${x1}" y="${Y(v)-3}" fill="${c}" font-size="10" text-anchor="end">${t}</text>`;
 for(let d=0;d<=20000;d+=5000)h+=`<text x="${X(d)}" y="${H2-18}" fill="#8a94a0" font-size="10" text-anchor="middle">${d.toLocaleString()}km</text>`;
 let ly='',lv='',gap=true;for(let d=500;d<=20000;d+=250){const r=antPath(f,d,E);if(!r){gap=true;continue}ly+=(gap?'M':'L')+X(d).toFixed(1)+' '+Y(r.sy).toFixed(1);lv+=(gap?'M':'L')+X(d).toFixed(1)+' '+Y(r.sv).toFixed(1);gap=false}
 h+=`<path d="${lv}" fill="none" stroke="#5fd3f3" stroke-width="2.2"/><path d="${ly}" fill="none" stroke="#f4a261" stroke-width="2.2"/><line x1="${X(ad)}" x2="${X(ad)}" y1="${y0}" y2="${y1}" stroke="#fff" stroke-dasharray="4 4" opacity=".6"/>`;
 h+=`<text x="${x0}" y="${H2-4}" fill="#8a94a0" font-size="10">相手までの距離（届く強さ dB、2.5kHz の帯域）。ぎざぎざは、ホップの数が 1 つ増えるところ</text>`;
 $('raS').innerHTML=`<svg viewBox="0 0 ${W2} ${H2}" role="img" aria-label="距離ごとの届く強さの比較">${h}</svg>`;
 // 文
 const t=[],m=v=>(v=Math.round(v),v>=12?'SSB・CW・FT8':v>=-15?'CW・FT8':v>=-20?'FT8 だけ':'届かない'),fm=v=>v<-40?'−40dB 未満':(v>0?'+':'')+Math.round(v)+'dB';
 const an=isYagi(f)?'八木':'水平ダイポール';t.push(`${ab} で、${an}は地上高 ${ah} m（${(ah/lam).toFixed(2)} 波長）。この高さでの${an}の強さのピークは、打ち上げ角 約 ${(()=>{let b=0,bd=0;for(let d=1;d<=89;d++){const v=gains(f,d)[0];if(v>b||!bd){b=v;bd=d}}return bd})()}° です。`);
 if(!pt)t.push(`<b>${ad.toLocaleString()} km</b> へは、いまの電離層では ${ab} が跳ね返らず、どちらのアンテナでも届きません。`);
 else{t.push(`<b>${ad.toLocaleString()} km</b> へは、${pt.n} ホップ・打ち上げ角 約 ${Math.round(pt.dl)}° が必要です。その角度で、${an} ${pt.gy.toFixed(1)}dBi、バーチカル ${pt.gv.toFixed(1)}dBi。`);
  t.push(`届く強さは、<span style="color:#f4a261">${an} ${fm(pt.sy)}（${m(pt.sy)}）</span>、<span style="color:#5fd3f3">バーチカル ${fm(pt.sv)}（${m(pt.sv)}）</span>。${Math.abs(pt.sy-pt.sv)<2?'ほぼ同じです。':pt.sy>pt.sv?`${an}が ${Math.round(pt.sy-pt.sv)}dB 強い。`:`<b>バーチカルが ${Math.round(pt.sv-pt.sy)}dB 強い</b>。`}`)}
 if(pt&&pt.sy<-40&&pt.sv<-40&&E.day>.05)t.push('日本側が昼なので、D 層の吸収で、どちらのアンテナでも届きません。');
 if(ah/lam<.3)t.push(`地上高が ${(ah/lam).toFixed(2)} 波長しかないので、水平のアンテナの電波は真上に近い高い角度に多く出て、DX に要る低い角度には弱くなります。${pt&&pt.sv>pt.sy?'低いバンドの DX でバーチカルが強いのは、このためです。':''}${ag!='sea'?'ただ、普通の陸地ではバーチカルも地面で損をするので、差は小さくなります。海の近くでは、バーチカルの低い角度がぐっと強くなります。':''}`);
 else if(pt&&pt.sy>pt.sv+2)t.push('1/2 波長以上の高さに上げた水平のアンテナは、地面の反射で低い角度が強くなり、バーチカルより有利になります。');
 $('raX').innerHTML=t.join('<br>')}
root.addEventListener('click',e=>{const b=e.target.closest('#rdA button');if(!b)return;const d=b.dataset;if(d.ab)ab=d.ab;if(d.ah)ah=+d.ah;if(d.ag)ag=d.ag;if(d.ap)ap=+d.ap;if(d.ad)ad=+d.ad;antDraw()});
// 段階（1 静か ～ 5 激しい）
const L={sp:v=>v<400?1:v<500?2:v<600?3:v<800?4:5,bz:v=>v>=2?1:v>-2?2:v>-5?3:v>-10?4:5,kp:v=>v<2?1:v<3?2:v<4?3:v<5?4:5,xr:v=>v<1e-6?1:v<1e-5?2:v<1e-4?4:5,au:v=>v<10?1:v<30?2:v<50?3:v<70?4:5};
const mode=()=>{try{if(window.RD_MODE)return window.RD_MODE}catch(e){}try{if(typeof MODE!=='undefined')return MODE}catch(e){}return'FT8'};
const hiPath=()=>{const k=V.kp;if(k==null)return null;return k<3?[1,'ふだんどおり']:k<4.5?[3,'少し弱まりやすい']:k<6?[4,'弱まりやすい']:[5,'大きく弱まる']};
function text(){const s=[],k=V.kp,au=aurN(),f=x=>x==null?'―':x;
 if(!tried){$('rdS').innerHTML='<div class="st"><b>読み込み中…</b></div>';return}
 if(k==null&&V.sp==null){$('rdS').innerHTML='<div class="st l3"><b>宇宙天気</b><p>NOAA から値を取得できていません。時間をおいて読み直してください。</p></div>';return}
 // 1 太陽では
 let a=[],l1=1;if(V.xr!=null){const c=xcls(V.xr);l1=L.xr(V.xr);a.push(V.xr>=1e-5?`${c} のフレアが起きています。昼側の短波が吸収されやすい状態です（デリンジャー現象）。`:`X 線は ${c} で、大きなフレアは起きていません。`)}
 if(V.sfi!=null)a.push(`SFI は ${V.sfi}（${V.sfi>=150?'高い':V.sfi>=100?'中くらい':'低い'}）。`);
 if((V.S??0)>=1){a.push(`高エネルギーの陽子が届いています（S${V.S}）。`);l1=Math.max(l1,4)}
 s.push(['太陽では',l1,a.join('')||'値を取得できていません。']);
 // 2 太陽風は
 a=[];let l2=1;if(V.sp!=null){l2=L.sp(V.sp);a.push(`秒速 ${Math.round(V.sp)}km（${V.sp<400?'ふだんどおり':V.sp<500?'やや速め':V.sp<600?'速い':'とても速い'}）。`)}
 if(V.bz!=null){l2=Math.max(l2,L.bz(V.bz));a.push(V.bz<=-5?`磁場は南向き（Bz ${V.bz.toFixed(1)}nT）で、地球の磁気圏への扉が開いています。`:V.bz<0?`磁場はやや南向き（Bz ${V.bz.toFixed(1)}nT）です。`:`磁場は北向き（Bz +${V.bz.toFixed(1)}nT）で、扉はほぼ閉じています。`)}
 if(V.bt!=null&&V.bt>=10&&(V.bz??0)>-5)a.push(`Bt が ${V.bt.toFixed(1)}nT と大きく、南を向くと急に乱れるおそれがあります。`);
 s.push(['太陽風は',l2,a.join('')||'値を取得できていません。']);
 // 3 地球の上空では
 a=[];let l3=k==null?2:L.kp(k);if(k!=null)a.push(`地磁気は Kp ${k.toFixed(1)}（${k<2?'静か':k<3?'ほぼ静か':k<4?'やや乱れ':k<5?'乱れ':'磁気嵐'}）。`);
 if(au!=null){l3=Math.max(l3,L.au(au));a.push(`北のオーロラ帯の確率は最大 ${Math.round(au)}％${au>=50?'で、低い緯度まで広がっています':au>=30?'で、やや広がっています':'で、広がってはいません'}。`)}
 else if(k!=null)a.push(`オーロラ帯の南の縁は、地磁気緯度 ${Math.round(66.5-2.04*k)}° ほどの目安です。`);
 if((V.S??0)>=1)a.push('極のまわりの電離層が吸収しやすくなっています（極冠吸収）。');
 s.push(['地球の上空では',l3,a.join('')]);
 {const z=seasonTxt();s.push(['季節と時間帯は',z[0],z[1]])}
 // 4 だから電波は
 const h=hiPath();a=[];let l4=h?h[0]:2;
 if(h)a.push(`北米東部・欧州など、オーロラ帯の近くを通る経路は<strong>${h[1]}</strong>。アジア・オセアニア・南米・アフリカの低い緯度の経路は、${k>=4.5?'上のバンドで少し弱まることがあります':'影響をあまり受けません'}。`);
 if(MU&&MU.mhz)a.push(`日本の近くの上空では、いま ${MU.mhz>=28?'10m 以上':BN[MU.mhz]+' まで'}が開いています（電波で測った値）。`);
 if(V.xr!=null&&V.xr>=1e-5){a.push('昼側の経路は、フレアが収まるまで弱まります。');l4=Math.max(l4,4)}
 if(k!=null&&k>=2.5&&k<3.5)a.push('やや乱れのときは、20・17m の高緯度の経路がかえって伸びることがありました（下の実データ）。');
 const m=mode();a.push(m=='SSB'?'SSB は余裕が小さいので、影響の小さい経路から狙うのが確実です。':m=='CW'?'CW は弱い信号でも拾えるので、弱まった経路でも粘る価値があります。':'FT8 は −20dB 前後まで届くので、弱まった経路でもまだ届くことがあります。');
 s.push(['だから電波は',l4,a.join('')]);
 $('rdS').innerHTML=s.map(x=>`<div class="st l${x[1]}"><b>${x[0]}</b><p>${x[2]}</p></div>`).join('')}
// ---- 証明のグラフ
function graph(){document.querySelectorAll('#rdP [data-rb]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.rb==pb));document.querySelectorAll('#rdP [data-rd]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.rd==pd));
 const H=PF[`${pd}_${pb}_hi`],Lo=PF[`${pd}_${pb}_lo`],W=640,Ht=260,x0=56,x1=W-16,y0=20,y1=Ht-46,ymin=.5,ymax=1.35,X=i=>x0+(i+.5)*(x1-x0)/5,Y=v=>y1-(v-ymin)/(ymax-ymin)*(y1-y0);
 const lab=['0〜1','2','3','4','5以上'];let g='';
 for(const v of[.6,.8,1,1.2])g+=`<line x1="${x0}" x2="${x1}" y1="${Y(v)}" y2="${Y(v)}" stroke="${v==1?'#8a8a92':'#2c2c31'}" stroke-width="${v==1?1.4:1}" ${v==1?'stroke-dasharray="4 4"':''}/><text x="${x0-8}" y="${Y(v)+4}" fill="#a6a6af" font-size="12" text-anchor="end">${v.toFixed(1)}</text>`;
 lab.forEach((t,i)=>g+=`<text x="${X(i)}" y="${y1+18}" fill="#a6a6af" font-size="12" text-anchor="middle">${t}</text>`);
 g+=`<text x="${(x0+x1)/2}" y="${Ht-6}" fill="#a6a6af" font-size="12" text-anchor="middle">Kp（1時間ごと）</text><text x="${x0}" y="12" fill="#a6a6af" font-size="12">普段を 1 とした、届いた国の数の比</text>`;
 const k=V.kp;if(k!=null){const i=k<1.5?0:k<2.5?1:k<3.5?2:k<4.5?3:4;g+=`<rect x="${X(i)-(x1-x0)/10}" y="${y0}" width="${(x1-x0)/5}" height="${y1-y0}" fill="#d8b14a" opacity=".1"/><text x="${X(i)}" y="${y0+12}" fill="#d8b14a" font-size="12" text-anchor="middle">いま</text>`}
 const ser=(d,c,dx)=>{let p='',q='';d.forEach((r,i)=>{if(r[0]==null)return;const x=X(i)+dx;q+=`<line x1="${x}" x2="${x}" y1="${Y(Math.min(ymax,r[2]))}" y2="${Y(Math.max(ymin,r[1]))}" stroke="${c}" stroke-width="2" opacity=".45"/><circle cx="${x}" cy="${Y(r[0])}" r="5.5" fill="${c}"/>`;p+=(p?'L':'M')+x+' '+Y(r[0])});return`<path d="${p}" fill="none" stroke="${c}" stroke-width="2.4"/>`+q};
 g+=ser(Lo,'#5fd3f3',7)+ser(H,'#f08a4b',-7);
 g+=`<circle cx="${x1-200}" cy="${y1-34}" r="5" fill="#f08a4b"/><text x="${x1-190}" y="${y1-30}" fill="#ececec" font-size="12.5">高緯度の経路（北米・欧州）</text><circle cx="${x1-200}" cy="${y1-14}" r="5" fill="#5fd3f3"/><text x="${x1-190}" y="${y1-10}" fill="#ececec" font-size="12.5">低い緯度の経路（アジアなど）</text>`;
 $('rdG').innerHTML=`<svg viewBox="0 0 ${W} ${Ht}" role="img" aria-label="Kp と、届いた国の数の比のグラフ">${g}</svg>`;
 const T={low:'80・40m では、Kp が上がるにつれて、<b>高緯度の経路だけが弱まり</b>ました（普段の 1.07 倍から、Kp 4.5 以上で 0.80 倍）。低い緯度の経路はほぼ 1 のままです。オーロラ帯の近くを通る経路ほど影響を受ける、という物理の筋道と合います。',
  mid:'20・17m では、意外なことに、Kp 2.5〜3.4 の「やや乱れ」のときに<b>高緯度の経路がかえって伸び</b>ました（1.18 倍）。乱れの始めに F 層の電子が増える「正相」と合うかもしれません。ただ、まだ確かめてはいません。1月以降に、荒れ始めから何時間目かで分けて確かめる予定です。',
  hi:'15〜10m では、Kp 3.5〜4.4 で、<b>高緯度の経路（0.69 倍）も低い緯度の経路（0.87 倍）も</b>弱まりました。乱れが進むと F 層の電子が減る「負相」が、低い緯度まで及ぶことと合います。上のバンドは、宇宙天気の影響が経路を選ばずに出やすいと言えそうです。'};
 $('rdT').innerHTML=T[pb]+(pd=='TX'?' 日本 → 海外（海外の局が日本の局を受信した報告）でも、傾向はほぼ同じです。':'')}
root.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.rb){pb=b.dataset.rb;graph()}if(b.dataset.rd){pd=b.dataset.rd;graph()}});
// ---- 流れの図（太陽 → 太陽風 → 磁気圏 → 電離層 → 短波）
const C=$('rdC');let P=[],seen=true,raf=0;const run=!matchMedia('(prefers-reduced-motion:reduce)').matches;
const col=l=>['#2bb3a3','#2bb3a3','#7fd3c6','#e9c46a','#f08a4b','#e05555'][l]||'#7fd3c6';
function frame(t){const dpr=Math.min(2,devicePixelRatio||1),W=Math.round(C.clientWidth*dpr),H=Math.round(W*.33);if(!W)return;if(C.width!=W||C.height!=H){C.width=W;C.height=H}
 const g=C.getContext('2d'),u=W/1000;g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,W,H);g.scale(u,u);
 // 星
 g.fillStyle='#fff';for(let i=0;i<60;i++){const x=(i*137.5)%1000,y=(i*71.3)%330;g.globalAlpha=.15+.15*Math.sin(t/900+i);g.fillRect(x,y,1.2,1.2)}g.globalAlpha=1;
 const sp=V.sp??400,den=V.den??4,bz=V.bz??0,k=V.kp??1,au=aurN(),xr=V.xr;
 // 太陽
 const sx=70,sy=165,fl=xr!=null&&xr>=1e-5;const gr=g.createRadialGradient(sx,sy,10,sx,sy,fl?120:90);gr.addColorStop(0,'#fff6c8');gr.addColorStop(.25,'#ffb23f');gr.addColorStop(.6,'#ff6a1a55');gr.addColorStop(1,'#ff6a1a00');g.fillStyle=gr;g.beginPath();g.arc(sx,sy,fl?120:90,0,7);g.fill();
 g.fillStyle='#ffcf5a';g.beginPath();g.arc(sx,sy,44,0,7);g.fill();
 if(fl){g.strokeStyle='#ffffffaa';g.lineWidth=3;const r=(t/8%200)+50;g.globalAlpha=Math.max(0,1-r/250);g.beginPath();g.arc(sx,sy,r,0,7);g.stroke();g.globalAlpha=1}
 // 地球（その日その時刻の向き。太陽を左に置き、夕方の側から見た姿）
 const ex=640,ey=170,R=62,GB=globe();
 // 磁気圏（太陽風の強さで押しつぶす）
 const pr=Math.max(.65,Math.min(1.1,Math.pow(400*400*4/(sp*sp*Math.max(.5,den)),1/6)));const mc=bz<=-5?'#f08a4b':bz<0?'#e9c46a':'#5fd3f3';
 g.strokeStyle=mc;g.lineWidth=1.6;for(let i=1;i<=4;i++){g.globalAlpha=.55-i*.09;g.beginPath();g.ellipse(ex+20*i,ey,(R+6+i*26)*pr+i*14,R+6+i*22,0,Math.PI*.5,Math.PI*1.5);g.stroke();g.beginPath();g.ellipse(ex+40*i,ey,(R+6+i*32)+i*26,R+6+i*22,0,-Math.PI*.5,Math.PI*.5);g.stroke()}g.globalAlpha=1;
 // 太陽風の粒
 const want=Math.round(20+Math.min(80,den*6));while(P.length<want)P.push({x:130+Math.random()*850,y:60+Math.random()*210,v:.6+Math.random()*.6});if(P.length>want)P.length=want;
 const vx=sp/400*2.2;g.fillStyle=bz<=-5?'#ffb46b':'#cfe8ff';
 for(const p of P){if(run)p.x+=vx*p.v;const bow=ex-(R+32)*pr-40;if(p.x>bow){const dy=p.y-ey;if(Math.abs(dy)<(R+70)*pr&&bz>-5){p.y+=Math.sign(dy||1)*2.2}else if(bz<=-5&&Math.abs(dy)<R+40&&p.x>ex-R){p.x=130+Math.random()*40;p.y=60+Math.random()*210}if(p.x>990){p.x=130+Math.random()*40;p.y=60+Math.random()*210}}
  g.globalAlpha=.85;g.fillRect(p.x,p.y-1.2,3.4,2.6);g.globalAlpha=.3;g.fillRect(p.x-vx*5,p.y-.6,vx*5,1.4)}g.globalAlpha=1;
 // 南向きなら、粒が極へ流れ込む（極の向きに合わせる）
 if(bz<0&&GB){const n=bz<=-5?14:5;g.strokeStyle='#ffb46b';g.lineWidth=1.4;const pa=Math.atan2(-GB.np[1],GB.np[0]);for(let i=0;i<n;i++){const ph=((t/1200+i/n)%1);g.globalAlpha=(1-ph)*.8;for(const s0 of[0,Math.PI]){const c=pa+s0;g.beginPath();g.arc(ex,ey,R+34-ph*26,c-.45+ph*.2,c-.2+ph*.2);g.stroke();g.beginPath();g.arc(ex,ey,R+34-ph*26,c+.2-ph*.2,c+.45-ph*.2);g.stroke()}}g.globalAlpha=1}
 // 地球の本体（昼夜・陸・いまのオーロラ）
 g.save();g.shadowColor='#5fb0ff';g.shadowBlur=14;g.fillStyle='#0a1a33';g.beginPath();g.arc(ex,ey,R,0,7);g.fill();g.restore();
 if(GB)g.drawImage(GB.c,ex-R,ey-R,2*R,2*R);
 // 地軸
 let jx=ex+18,jy=ey-12,jb=false;
 if(GB){const[nx,ny]=GB.np,L1=R*1.42;g.strokeStyle='#ffffffcc';g.lineWidth=1.6;g.setLineDash([5,4]);g.beginPath();g.moveTo(ex-nx*L1,ey+ny*L1);g.lineTo(ex+nx*L1,ey-ny*L1);g.stroke();g.setLineDash([]);
  g.fillStyle='#fff';g.font='700 12px "Noto Sans JP","Yu Gothic UI",Meiryo,sans-serif';g.textAlign='center';g.fillText('N',ex+nx*(L1+9),ey-ny*(L1+9)+4);g.fillText('S',ex-nx*(L1+9),ey+ny*(L1+9)+4);
  jx=ex+R*GB.jp[0];jy=ey-R*GB.jp[1];jb=GB.jp[2]<0}
 // 短波の経路（日本から2本）
 const hp=hiPath(),hc=col(hp?hp[0]:2),lc=col(k>=4.5?3:1);
 const arc=(x2,y2,cy,c,w)=>{g.strokeStyle=c;g.lineWidth=w;g.beginPath();g.moveTo(jx,jy);g.quadraticCurveTo((jx+x2)/2,cy,x2,y2);g.stroke();const ph=(t/1600)%1;const bx=(1-ph)*(1-ph)*jx+2*(1-ph)*ph*(jx+x2)/2+ph*ph*x2,by=(1-ph)*(1-ph)*jy+2*(1-ph)*ph*cy+ph*ph*y2;g.fillStyle='#fff';g.beginPath();g.arc(bx,by,3,0,7);g.fill()};
 arc(930,86,0,hc,hp&&hp[0]>=4?2:3.5);arc(930,262,250,lc,3.5);if(jb){g.strokeStyle='#ff3b3b';g.lineWidth=2;g.beginPath();g.arc(jx,jy,4,0,7);g.stroke()}else{g.fillStyle='#ff3b3b';g.beginPath();g.arc(jx,jy,4,0,7);g.fill()}
 // 文字
 g.font='700 15px "Noto Sans JP","Yu Gothic UI",Meiryo,sans-serif';g.textAlign='center';g.fillStyle='#ffe7a8';g.fillText('太陽',sx,sy+70);
 g.font='600 12.5px "Noto Sans JP","Yu Gothic UI",Meiryo,sans-serif';g.fillStyle='#dfe6ea';
 g.fillText(xr!=null?`X線 ${xcls(xr)}`:'X線 ―',sx,sy+88);g.fillText(`SFI ${V.sfi??'―'}`,sx,sy+104);
 g.font='700 15px "Noto Sans JP","Yu Gothic UI",Meiryo,sans-serif';g.fillStyle='#cfe8ff';g.fillText('太陽風',330,40);
 g.font='600 12.5px "Noto Sans JP","Yu Gothic UI",Meiryo,sans-serif';g.fillStyle='#dfe6ea';g.fillText(`秒速 ${V.sp!=null?Math.round(V.sp):'―'} km・密度 ${V.den!=null?V.den.toFixed(1):'―'}`,330,58);
 g.fillStyle=mc;g.fillText(`Bz ${V.bz!=null?(V.bz>0?'+':'')+V.bz.toFixed(1):'―'} nT（${bz<=-5?'南向き：扉が開く':bz<0?'やや南向き':'北向き：扉は閉じる'}）`,330,300);
 g.font='700 15px "Noto Sans JP","Yu Gothic UI",Meiryo,sans-serif';g.fillStyle='#ececec';g.fillText('地球の磁気圏',ex-70,40);g.font='600 12.5px "Noto Sans JP","Yu Gothic UI",Meiryo,sans-serif';g.fillStyle=col(V.kp==null?2:L.kp(k));g.fillText(`Kp ${V.kp!=null?k.toFixed(1):'―'}`,ex-70,58);
 g.fillStyle='#7dffb0';g.fillText(`いまのオーロラ（最大 ${au!=null?Math.round(au)+'％':'―'}）`,ex-180,106);if(GB){g.fillStyle='#dfe6ea';g.font='600 11.5px "Noto Sans JP","Yu Gothic UI",Meiryo,sans-serif';g.fillText(GB.tx.replace('（','\n（').split('\n')[0],ex-180,123);g.fillText(GB.tx.split('（')[1]?'（'+GB.tx.split('（')[1]:'',ex-180,138);if(jb){g.fillStyle='#ff9a9a';g.fillText('日本は裏側（朝の側）',ex-180,154)}}
 g.textAlign='right';g.font='700 13px "Noto Sans JP","Yu Gothic UI",Meiryo,sans-serif';g.fillStyle=hc;g.fillText(`高緯度の経路：${hp?hp[1]:'―'}`,990,26);g.fillStyle=lc;g.fillText(`低い緯度の経路：${k>=4.5?'上のバンドで少し弱まる':'影響小'}`,990,292);
 g.textAlign='left';g.font='11px "Noto Sans JP","Yu Gothic UI",Meiryo,sans-serif';g.fillStyle='#8a94a0';g.fillText('模式図です（大きさ・距離は実際とは違います）。地球はいまの日時の向きで、太陽を左に、夕方の側から見た姿です。オーロラは NOAA OVATION。',12,322)}

// ---- いまの地球（昼夜・陸・オーロラ・地軸）。1分ごとに描き直す
let LM=null,GBc=null,GBt=0,GBa=null;
fetch('land.json').then(r=>r.json()).then(x=>{const c=document.createElement('canvas');c.width=360;c.height=180;const q=c.getContext('2d');q.fillStyle='#fff';for(const r of x.rings){q.beginPath();r.forEach(([lo,la],k)=>{const X=lo+180,Y=90-la;k?q.lineTo(X,Y):q.moveTo(X,Y)});q.fill()}LM=q.getImageData(0,0,360,180).data;GBt=0}).catch(()=>{});
const aurGrid=()=>{try{if(typeof AUR!=='undefined'&&AUR){if(AUR.grid)return AUR.grid;if(AUR.length===360*181)return AUR}}catch(e){}return null};
function globe(){const ag=aurGrid(),now=Date.now();if(GBc&&now-GBt<6e4&&ag===GBa)return GBc;GBt=now;GBa=ag;
 const d=new Date(now),n=(now-Date.UTC(d.getUTCFullYear(),0,0))/864e5,gg=2*Math.PI*(n-81)/365,h=d.getUTCHours()+d.getUTCMinutes()/60,eq=9.87*Math.sin(2*gg)-7.53*Math.cos(gg)-1.5*Math.sin(gg),dec=23.44*Math.sin(gg),r=Math.PI/180;
 const V3=(la,lo)=>[Math.cos(la*r)*Math.cos(lo*r),Math.cos(la*r)*Math.sin(lo*r),Math.sin(la*r)],dt=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],cr=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],nz=a=>{const m=Math.hypot(...a);return a.map(x=>x/m)};
 const S=V3(dec,(12-h-eq/60)*15),NP=[0,0,1],RT=S.map(x=>-x),UP=nz(NP.map((x,i)=>x-dt(NP,S)*S[i])),OB=cr(RT,UP),J=V3(35.7,139.7);
 const N=150,c=document.createElement('canvas');c.width=N;c.height=N;const q=c.getContext('2d'),I=q.createImageData(N,N),D=I.data;
 for(let y=0;y<N;y++)for(let x=0;x<N;x++){const X=(x+.5)/N*2-1,Y=1-(y+.5)/N*2,rr=X*X+Y*Y;if(rr>1)continue;const Z=Math.sqrt(1-rr),Pt=[0,1,2].map(i=>X*RT[i]+Y*UP[i]+Z*OB[i]),la=Math.asin(Math.max(-1,Math.min(1,Pt[2])))/r,lo=Math.atan2(Pt[1],Pt[0])/r;
  const li=LM?LM[((Math.min(179,Math.floor(90-la)))*360+((Math.floor(lo+180)%360+360)%360))*4]>128:false,sd=dt(Pt,S),day=Math.max(0,Math.min(1,(sd+.08)/.16)),lit=.18+.82*day,limb=.75+.25*Z;
  let R0=li?62:22,G0=li?104:70,B0=li?70:140;R0*=lit*limb;G0*=lit*limb;B0*=lit*limb;
  if(ag){const A=ag[((Math.round(lo)%360+360)%360)*181+Math.round(la)+90]||0;if(A>=3){const w=Math.min(1,A/35)*(day>.5?.55:.95);R0=R0*(1-w)+70*w;G0=G0*(1-w)+255*w;B0=B0*(1-w)+150*w}}
  const k=(y*N+x)*4;D[k]=R0;D[k+1]=G0;D[k+2]=B0;D[k+3]=255}
 q.putImageData(I,0,0);
 const np=[dt(NP,RT),dt(NP,UP)],jp=[dt(J,RT),dt(J,UP),dt(J,OB)],tl=Math.abs(dec).toFixed(1),mo=new Date(now+9*36e5).getUTCMonth()+1,sn=[12,1,2].includes(mo)?'冬':[6,7,8].includes(mo)?'夏':[3,4,5].includes(mo)?'春':'秋';
 GBc={c,np,jp,tx:`地軸：北極が太陽の${dec<0?'反対側':'側'}へ ${tl}° 傾いている（北半球は${sn}）`};return GBc}
function loop(t){raf=0;if(!seen||document.hidden)return;if(t-(loop.t||0)>33){loop.t=t;frame(t)}if(run)raf=requestAnimationFrame(loop)}
const kick=()=>{if(!raf&&seen&&!document.hidden)raf=requestAnimationFrame(loop)};
new IntersectionObserver(e=>{seen=e[0].isIntersecting;kick()}).observe(C);document.addEventListener('visibilitychange',kick);new ResizeObserver(()=>{if(!run)frame(1500);kick()}).observe(C);
const rl=document.getElementById('reload');if(rl)rl.addEventListener('click',load);
text();graph();nightWin();hopDraw();antDraw();kick();load();mufLoad();setInterval(mufLoad,6e5);setInterval(load,6e5);setInterval(()=>{text();nightWin();if(!run)frame(1500)},6e4)})();

(function(){
  "use strict";
  const $=id=>document.getElementById(id);
  const fmt=n=>Number(n).toLocaleString("vi-VN",{maximumFractionDigits:2});
  let charts=[];
  function build(){
    const panel=$("panel-economy");
    if(!panel || !panel.classList.contains("active")) return;
    const canvases=["eco-gdp-chart","eco-inf-chart","eco-combo-chart","eco-stage-chart"].map($);
    if(canvases.some(c=>!c || c.getBoundingClientRect().width<80)) return;
    if(!window.Chart || typeof GDP_ROWS==="undefined" || typeof INFLATION_ROWS==="undefined") return;

    const from=Math.max(1985,Math.min(2024,Number($("eco-from").value)||1985));
    const to=Math.max(1985,Math.min(2024,Number($("eco-to").value)||2024));
    const lo=Math.min(from,to), hi=Math.max(from,to);
    $("eco-from").value=lo; $("eco-to").value=hi;
    const gdp=GDP_ROWS.filter(r=>r.year>=lo&&r.year<=hi);
    const inf=INFLATION_ROWS.filter(r=>r.year>=lo&&r.year<=hi);
    const infMap=new Map(inf.map(r=>[r.year,r.inflation]));
    const both=gdp.filter(r=>infMap.has(r.year)).map(r=>({year:r.year,gdp:r.gdp,inf:infMap.get(r.year)}));
    const avg=a=>a.length?a.reduce((s,v)=>s+v,0)/a.length:NaN;
    $("eco-count").textContent=`${gdp.length} / ${inf.length}`;
    $("eco-gdp-mean").textContent=Number.isFinite(avg(gdp.map(r=>r.gdp)))?fmt(avg(gdp.map(r=>r.gdp)))+"%":"—";
    $("eco-inf-mean").textContent=Number.isFinite(avg(inf.map(r=>r.inflation)))?fmt(avg(inf.map(r=>r.inflation)))+"%":"—";

    charts.forEach(c=>{try{c.destroy()}catch(e){}});
    charts=[];
    const cyan="#35d8ff",orange="#ffb454",grid="rgba(115,166,205,.15)",ticks="#9db5cc";
    const common={
      responsive:true,maintainAspectRatio:false,
      animation:{duration:350,easing:"easeOutQuart"},
      interaction:{mode:"nearest",intersect:false},
      events:["mousemove","mouseout","click","touchstart","touchmove"],
      plugins:{
        legend:{display:true,labels:{color:"#c6deef",usePointStyle:true,boxWidth:8,padding:16}},
        tooltip:{enabled:true,mode:"nearest",intersect:false,backgroundColor:"rgba(2,12,25,.96)",borderColor:"rgba(53,216,255,.5)",borderWidth:1,titleColor:"#eaf8ff",bodyColor:"#d1e8f7",padding:11,displayColors:true,
          callbacks:{label:c=>`${c.dataset.label}: ${fmt(c.parsed.y)}%`}},
        zoom:{pan:{enabled:true,mode:"x"},zoom:{wheel:{enabled:true},pinch:{enabled:true},drag:{enabled:true,backgroundColor:"rgba(53,216,255,.10)",borderColor:cyan,borderWidth:1},mode:"x"}}
      },
      scales:{x:{ticks:{color:ticks,maxTicksLimit:12},grid:{color:grid}},y:{ticks:{color:ticks,callback:v=>fmt(v)+"%"},grid:{color:grid}}}
    };
    function line(id,labels,datasets,extra={}){
      const ch=new Chart($(id),{type:"line",data:{labels,datasets},options:{...common,...extra,scales:{...common.scales,...(extra.scales||{})}}});
      charts.push(ch);
    }
    line("eco-gdp-chart",gdp.map(r=>r.year),[{label:"Tăng trưởng GDP (%)",data:gdp.map(r=>r.gdp),borderColor:cyan,backgroundColor:"rgba(53,216,255,.10)",borderWidth:2.4,pointRadius:2.5,pointHoverRadius:7,pointHitRadius:12,tension:.18,fill:true}]);
    charts.push(new Chart($("eco-inf-chart"),{type:"bar",data:{labels:inf.map(r=>r.year),datasets:[{label:"Lạm phát (%)",data:inf.map(r=>r.inflation),backgroundColor:"rgba(255,180,84,.76)",borderColor:orange,borderWidth:1,borderRadius:3,hoverBackgroundColor:"#ffd08b"}]},options:common}));
    line("eco-combo-chart",both.map(r=>r.year),[
      {label:"Tăng trưởng GDP (%)",data:both.map(r=>r.gdp),borderColor:cyan,backgroundColor:"transparent",borderWidth:2.4,pointRadius:2.5,pointHoverRadius:7,pointHitRadius:12,tension:.15,yAxisID:"y"},
      {label:"Lạm phát (%)",data:both.map(r=>r.inf),borderColor:orange,backgroundColor:"transparent",borderWidth:2.4,pointRadius:2.5,pointHoverRadius:7,pointHitRadius:12,tension:.15,yAxisID:"y1"}
    ],{scales:{
      x:common.scales.x,
      y:{position:"left",ticks:{color:cyan,callback:v=>fmt(v)+"%"},grid:{color:grid},title:{display:true,text:"GDP (%)",color:cyan}},
      y1:{position:"right",ticks:{color:orange,callback:v=>fmt(v)+"%"},grid:{drawOnChartArea:false},title:{display:true,text:"Lạm phát (%)",color:orange}}
    }});
    const periods=[["1996–2007",1996,2007],["2008–2012",2008,2012],["2013–2019",2013,2019],["2020–2024",2020,2024]];
    const grouped=periods.map(([label,a,b])=>{const rows=both.filter(r=>r.year>=a&&r.year<=b);return {label,gdp:avg(rows.map(r=>r.gdp)),inf:avg(rows.map(r=>r.inf))}});
    charts.push(new Chart($("eco-stage-chart"),{type:"bar",data:{labels:grouped.map(r=>r.label),datasets:[
      {label:"GDP trung bình (%)",data:grouped.map(r=>r.gdp),backgroundColor:"rgba(53,216,255,.8)",borderColor:cyan,borderWidth:1,borderRadius:3},
      {label:"Lạm phát trung bình (%)",data:grouped.map(r=>r.inf),backgroundColor:"rgba(255,180,84,.8)",borderColor:orange,borderWidth:1,borderRadius:3}
    ]},options:common}));
    if(window.ChartZoom){try{Chart.register(ChartZoom)}catch(e){}}
  }
  let queued=false;
  function schedule(){if(queued)return;queued=true;requestAnimationFrame(()=>requestAnimationFrame(()=>{queued=false;build()}));}
  document.addEventListener("DOMContentLoaded",()=>{
    document.querySelectorAll('.project-tab[data-tab="economy"]').forEach(b=>b.addEventListener("click",()=>setTimeout(schedule,80)));
    const panel=$("panel-economy");
    if(panel && window.MutationObserver)new MutationObserver(schedule).observe(panel,{attributes:true,attributeFilter:["class"]});
    window.addEventListener("project-tab-opened",e=>{if(e.detail==="economy")schedule()});
    window.addEventListener("resize",schedule);
    $("eco-apply")?.addEventListener("click",schedule);
    $("eco-reset")?.addEventListener("click",()=>setTimeout(schedule,20));
    $("eco-zoom-reset")?.addEventListener("click",()=>charts.forEach(c=>c.resetZoom?.()));
    schedule();
  });
})();

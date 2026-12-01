(function(){
  if(!window.Chart){
    // SVG fallback: charts remain visible even when the Chart.js CDN is blocked.
    const $id=id=>document.getElementById(id);
    const fmt=n=>Number(n).toLocaleString('vi-VN',{maximumFractionDigits:2});
    const renderSVG=(id,labels,series,kind='line')=>{
      const box=$id(id)?.parentElement;
      if(!box||!labels.length)return;
      const W=760,H=290,L=58,R=18,T=18,B=42,plotW=W-L-R,plotH=H-T-B;
      const all=series.flatMap(s=>s.data.map(Number).filter(Number.isFinite));
      if(!all.length)return;
      let min=Math.min(0,...all),max=Math.max(...all); if(max===min)max=min+1;
      const y=v=>T+(max-v)/(max-min)*plotH;
      const x=i=>L+(labels.length<=1?plotW/2:i*plotW/(labels.length-1));
      let svg='';
      for(let k=0;k<=4;k++){
        const v=min+(max-min)*k/4, yy=y(v);
        svg+=`<line x1="${L}" y1="${yy}" x2="${W-R}" y2="${yy}" stroke="rgba(130,170,205,.18)"/><text x="${L-8}" y="${yy+4}" text-anchor="end" fill="#9db5cc" font-size="11">${fmt(v)}%</text>`;
      }
      if(kind==='bar'){
        const groupW=plotW/Math.max(1,labels.length), barW=groupW/(series.length+1);
        series.forEach((s,si)=>s.data.forEach((v,i)=>{
          const xx=L+i*groupW+si*barW+barW*.12, yy=y(Number(v));
          svg+=`<rect x="${xx}" y="${yy}" width="${barW*.76}" height="${Math.max(1,T+plotH-yy)}" rx="2" fill="${s.color}" opacity=".82"><title>${labels[i]} · ${s.label}: ${fmt(v)}%</title></rect>`;
        }));
      }else{
        series.forEach(s=>{
          const pts=s.data.map((v,i)=>`${x(i)},${y(Number(v))}`).join(' ');
          svg+=`<polyline points="${pts}" fill="none" stroke="${s.color}" stroke-width="2.8" stroke-linejoin="round" stroke-linecap="round"/>`;
          s.data.forEach((v,i)=>{svg+=`<circle cx="${x(i)}" cy="${y(Number(v))}" r="3.2" fill="${s.color}"><title>${labels[i]} · ${s.label}: ${fmt(v)}%</title></circle>`;});
        });
      }
      const step=Math.max(1,Math.ceil(labels.length/9));
      labels.forEach((lab,i)=>{if(i%step===0||i===labels.length-1)svg+=`<text x="${x(i)}" y="${H-12}" text-anchor="middle" fill="#9db5cc" font-size="10">${lab}</text>`;});
      const legend=series.map((s,i)=>`<span style="display:inline-flex;align-items:center;gap:6px;margin-right:14px;color:#c6deef;font-size:11px"><i style="display:inline-block;width:9px;height:9px;border-radius:50%;background:${s.color}"></i>${s.label}</span>`).join('');
      box.innerHTML=`<div style="margin:0 0 8px">${legend}</div><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Biểu đồ dữ liệu">${svg}</svg>`;
    };
    const drawFallbackEconomy=()=>{
      const from=Math.max(1985,Math.min(2024,Number($id('eco-from').value)||1985));
      const to=Math.max(1985,Math.min(2024,Number($id('eco-to').value)||2024));
      const lo=Math.min(from,to),hi=Math.max(from,to);
      const gd=GDP_ROWS.filter(r=>r.year>=lo&&r.year<=hi);
      const inf=INFLATION_ROWS.filter(r=>r.year>=lo&&r.year<=hi);
      const infMap=new Map(inf.map(r=>[r.year,r.inflation]));
      const both=gd.filter(r=>infMap.has(r.year)).map(r=>({year:r.year,gdp:r.gdp,inflation:infMap.get(r.year)}));
      const avg=a=>a.length?a.reduce((s,v)=>s+v,0)/a.length:NaN;
      $id('eco-count').textContent=gd.length+' / '+inf.length;
      $id('eco-gdp-mean').textContent=Number.isFinite(avg(gd.map(r=>r.gdp)))?fmt(avg(gd.map(r=>r.gdp)))+'%':'—';
      $id('eco-inf-mean').textContent=Number.isFinite(avg(inf.map(r=>r.inflation)))?fmt(avg(inf.map(r=>r.inflation)))+'%':'—';
      renderSVG('eco-gdp-chart',gd.map(r=>r.year),[{label:'Tăng trưởng GDP (%)',data:gd.map(r=>r.gdp),color:'#35d8ff'}]);
      renderSVG('eco-inf-chart',inf.map(r=>r.year),[{label:'Lạm phát (%)',data:inf.map(r=>r.inflation),color:'#ffb454'}],'bar');
      renderSVG('eco-combo-chart',both.map(r=>r.year),[
        {label:'Tăng trưởng GDP (%)',data:both.map(r=>r.gdp),color:'#35d8ff'},
        {label:'Lạm phát (%)',data:both.map(r=>r.inflation),color:'#ffb454'}
      ]);
      const periods=[['1996–2007',1996,2007],['2008–2012',2008,2012],['2013–2019',2013,2019],['2020–2024',2020,2024]];
      const stage=periods.map(([label,a,b])=>{const z=both.filter(r=>r.year>=a&&r.year<=b);return {label,gdp:avg(z.map(r=>r.gdp)),inflation:avg(z.map(r=>r.inflation))};});
      renderSVG('eco-stage-chart',stage.map(r=>r.label),[
        {label:'GDP trung bình (%)',data:stage.map(r=>r.gdp),color:'#35d8ff'},
        {label:'Lạm phát trung bình (%)',data:stage.map(r=>r.inflation),color:'#ffb454'}
      ],'bar');
    };
    if(typeof GDP_ROWS!=='undefined'&&typeof INFLATION_ROWS!=='undefined'){
      drawFallbackEconomy();
      $id('eco-apply').addEventListener('click',drawFallbackEconomy);
      $id('eco-reset').addEventListener('click',()=>{$id('eco-from').value=1985;$id('eco-to').value=2024;drawFallbackEconomy();});
      $id('eco-zoom-reset').addEventListener('click',drawFallbackEconomy);
    }
    return;
  }
  if(window.ChartZoom) Chart.register(window.ChartZoom);
  const gridColor='rgba(115,166,205,.13)', tickColor='#9db5cc';
  const fmt=n=>Number(n).toLocaleString('vi-VN',{maximumFractionDigits:2});
  const baseOptions=(extra={})=>({
    responsive:true,maintainAspectRatio:false,interaction:{mode:'index',intersect:false},
    plugins:{
      legend:{labels:{color:'#c6deef',usePointStyle:true,boxWidth:8,font:{size:10}}},
      tooltip:{backgroundColor:'rgba(2,12,25,.96)',borderColor:'rgba(53,216,255,.5)',borderWidth:1,titleColor:'#e8f8ff',bodyColor:'#c6e5f7',padding:11}
    },
    scales:{
      x:{ticks:{color:tickColor,maxTicksLimit:12},grid:{color:gridColor}},
      y:{ticks:{color:tickColor},grid:{color:gridColor}}
    },
    plugins:{legend:{labels:{color:'#c6deef',usePointStyle:true,boxWidth:8,font:{size:10}}},tooltip:{backgroundColor:'rgba(2,12,25,.96)',borderColor:'rgba(53,216,255,.5)',borderWidth:1,titleColor:'#e8f8ff',bodyColor:'#c6e5f7',padding:11},
      zoom:{zoom:{drag:{enabled:true,backgroundColor:'rgba(53,216,255,.12)',borderColor:'#35d8ff',borderWidth:1},wheel:{enabled:true},pinch:{enabled:true},mode:'x'},pan:{enabled:true,mode:'x'}}},
    ...extra
  });

  // CHUYÊN ĐỀ 02: Phân tích dữ liệu ABC-27
  let stockChart=null;
  const $=id=>document.getElementById(id);
  const maValues=(arr,n)=>arr.map((_,i)=>i<n-1?null:arr.slice(i-n+1,i+1).reduce((a,b)=>a+b,0)/n);
  function drawStock(){
    const col=$('stock-column').value, period=Number($('stock-ma').value);
    let from=Math.max(1,Math.min(365,Number($('stock-from').value)||1));
    let to=Math.max(1,Math.min(365,Number($('stock-to').value)||365));
    if(from>to){[from,to]=[to,from];$('stock-from').value=from;$('stock-to').value=to}
    $('stock-ma-label').textContent=period+' ngày';
    const all=STOCK_ROWS.map(r=>r[col]), ma=maValues(all,period);
    const rows=STOCK_ROWS.filter(r=>r.day>=from&&r.day<=to);
    const labels=rows.map(r=>'Phiên '+r.day), vals=rows.map(r=>r[col]);
    const maSlice=ma.slice(from-1,to);
    if(stockChart) stockChart.destroy();
    stockChart=new Chart($('stock-live-chart'),{
      type:'line',
      data:{labels,datasets:[
        {label:col,data:vals,borderColor:'#35d8ff',backgroundColor:'rgba(53,216,255,.10)',borderWidth:1.8,pointRadius:0,pointHoverRadius:4,tension:.16,fill:true},
        {label:'MA '+period+' ngày',data:maSlice,borderColor:'#ffb454',backgroundColor:'transparent',borderWidth:1.7,borderDash:[6,4],pointRadius:0,pointHoverRadius:3,spanGaps:false,tension:.12}
      ]},
      options:baseOptions({scales:{x:{ticks:{color:tickColor,maxTicksLimit:14},grid:{color:gridColor}},y:{ticks:{color:tickColor,callback:v=>fmt(v)},grid:{color:gridColor},title:{display:true,text:'Giá (đơn vị theo dữ liệu)',color:tickColor}}}})
    });
    const mean=vals.reduce((a,b)=>a+b,0)/vals.length;
    $('stock-count').textContent=rows.length;
    $('stock-mean').textContent=fmt(mean);
    $('stock-min').textContent=fmt(Math.min(...vals));
    $('stock-max').textContent=fmt(Math.max(...vals));
    const tbody=$('stock-data-table').querySelector('tbody');
    tbody.innerHTML=rows.slice(0,100).map((r,i)=>`<tr><td>${r.day}</td><td>${fmt(r[col])}</td><td>${maSlice[i]===null?'—':fmt(maSlice[i])}</td></tr>`).join('');
    $('stock-table-note').textContent=`Đang hiển thị ${Math.min(rows.length,100)} trên ${rows.length} dòng trong khoảng phiên ${from}–${to}.`;
  }
  $('stock-apply').addEventListener('click',drawStock);
  $('stock-ma').addEventListener('input',()=>{$('stock-ma-label').textContent=$('stock-ma').value+' ngày'});
  $('stock-column').addEventListener('change',drawStock);
  $('stock-ma').addEventListener('change',drawStock);
  $('stock-reset').addEventListener('click',()=>{$('stock-column').value='Giá_1';$('stock-ma').value=10;$('stock-from').value=1;$('stock-to').value=365;drawStock()});
  $('stock-zoom-reset').addEventListener('click',()=>stockChart&&stockChart.resetZoom());
  drawStock();

  // CHUYÊN ĐỀ 04: Phân tích GDP và lạm phát
  let gdpChart=null,infChart=null,comboChart=null,stageChart=null;
  function drawEconomy(){
    const chartCanvas=$('eco-gdp-chart');
    if(!chartCanvas || chartCanvas.getBoundingClientRect().width < 40) return;
    let from=Math.max(1985,Math.min(2024,Number($('eco-from').value)||1985));
    let to=Math.max(1985,Math.min(2024,Number($('eco-to').value)||2024));
    if(from>to){[from,to]=[to,from];$('eco-from').value=from;$('eco-to').value=to}
    const gd=GDP_ROWS.filter(r=>r.year>=from&&r.year<=to), inf=INFLATION_ROWS.filter(r=>r.year>=from&&r.year<=to);
    const both=gd.map(g=>{const x=inf.find(i=>i.year===g.year);return x?{year:g.year,gdp:g.gdp,inflation:x.inflation}:null}).filter(Boolean);
    const mean=a=>a.length?a.reduce((s,x)=>s+x,0)/a.length:NaN;
    $('eco-count').textContent=gd.length+' / '+inf.length;
    $('eco-gdp-mean').textContent=Number.isFinite(mean(gd.map(x=>x.gdp)))?fmt(mean(gd.map(x=>x.gdp)))+'%':'—';
    $('eco-inf-mean').textContent=Number.isFinite(mean(inf.map(x=>x.inflation)))?fmt(mean(inf.map(x=>x.inflation)))+'%':'—';
    const makeLine=(canvas,labels,data,label,color)=>new Chart(canvas,{type:'line',data:{labels,datasets:[{label,data,borderColor:color,backgroundColor:color+'22',borderWidth:2,pointRadius:2.5,pointHoverRadius:6,tension:.18,fill:true}]},options:baseOptions({scales:{x:{ticks:{color:tickColor,maxTicksLimit:12},grid:{color:gridColor}},y:{ticks:{color:tickColor,callback:v=>v+'%'},grid:{color:gridColor}}}})});
    [gdpChart,infChart,comboChart,stageChart].forEach(c=>c&&c.destroy());
    gdpChart=makeLine($('eco-gdp-chart'),gd.map(x=>x.year),gd.map(x=>x.gdp),'Tăng trưởng GDP (%)','#35d8ff');
    infChart=new Chart($('eco-inf-chart'),{type:'bar',data:{labels:inf.map(x=>x.year),datasets:[{label:'Lạm phát (%)',data:inf.map(x=>x.inflation),backgroundColor:'rgba(255,170,78,.72)',borderColor:'#ffb454',borderWidth:1,borderRadius:3}]},options:baseOptions({scales:{x:{ticks:{color:tickColor,maxTicksLimit:12},grid:{color:gridColor}},y:{ticks:{color:tickColor,callback:v=>v+'%'},grid:{color:gridColor}}}})});
    comboChart=new Chart($('eco-combo-chart'),{type:'line',data:{labels:both.map(x=>x.year),datasets:[
      {label:'Tăng trưởng GDP (%)',data:both.map(x=>x.gdp),yAxisID:'y',borderColor:'#35d8ff',backgroundColor:'transparent',borderWidth:2,pointRadius:2.5,tension:.15},
      {label:'Lạm phát (%)',data:both.map(x=>x.inflation),yAxisID:'y1',borderColor:'#ffad52',backgroundColor:'transparent',borderWidth:2,pointRadius:2.5,tension:.15}
    ]},options:baseOptions({scales:{x:{ticks:{color:tickColor,maxTicksLimit:12},grid:{color:gridColor}},y:{position:'left',ticks:{color:'#35d8ff',callback:v=>v+'%'},grid:{color:gridColor},title:{display:true,text:'GDP (%)',color:'#35d8ff'}},y1:{position:'right',ticks:{color:'#ffb454',callback:v=>v+'%'},grid:{drawOnChartArea:false},title:{display:true,text:'Lạm phát (%)',color:'#ffb454'}}}})});
    const periods=[['1996–2007',1996,2007],['2008–2012',2008,2012],['2013–2019',2013,2019],['2020–2024',2020,2024]];
    const periodRows=periods.map(p=>{const arr=both.filter(x=>x.year>=p[1]&&x.year<=p[2]);return {label:p[0],gdp:mean(arr.map(x=>x.gdp)),inf:mean(arr.map(x=>x.inflation))}});
    stageChart=new Chart($('eco-stage-chart'),{type:'bar',data:{labels:periodRows.map(x=>x.label),datasets:[
      {label:'Tăng trưởng GDP trung bình (%)',data:periodRows.map(x=>x.gdp),backgroundColor:'rgba(53,216,255,.72)',borderColor:'#35d8ff',borderWidth:1},
      {label:'Tỷ lệ lạm phát trung bình (%)',data:periodRows.map(x=>x.inf),backgroundColor:'rgba(255,180,84,.72)',borderColor:'#ffb454',borderWidth:1}
    ]},options:baseOptions({scales:{x:{ticks:{color:tickColor},grid:{color:gridColor}},y:{ticks:{color:tickColor,callback:v=>v+'%'},grid:{color:gridColor}}}})});
  }
  // Các tab được ẩn lúc tải trang; chỉ khởi tạo biểu đồ khi tab Kinh tế thực sự mở.
  window.addEventListener('project-tab-opened',event=>{
    if(event.detail==='economy'){
      requestAnimationFrame(()=>requestAnimationFrame(()=>{
        drawEconomy();
        [gdpChart,infChart,comboChart,stageChart].forEach(chart=>{if(chart){chart.resize();chart.update('none');}});
      }));
    }
  });
  window.addEventListener('resize',()=>{
    if(document.getElementById('panel-economy')?.classList.contains('active')){
      [gdpChart,infChart,comboChart,stageChart].forEach(chart=>{if(chart)chart.resize();});
    }
  });
  $('eco-apply').addEventListener('click',drawEconomy);
  $('eco-reset').addEventListener('click',()=>{$('eco-from').value=1985;$('eco-to').value=2024;drawEconomy()});
  $('eco-zoom-reset').addEventListener('click',()=>[gdpChart,infChart,comboChart,stageChart].forEach(c=>c&&c.resetZoom()));
  drawEconomy();
})();

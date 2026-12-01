(function(){
  if(!window.Chart){
    const fmtFallback=n=>Number(n).toLocaleString('vi-VN',{maximumFractionDigits:1});
    const makeFallback=(id,rows,key,label,color,type='line')=>{
      const box=document.getElementById(id)?.parentElement;
      if(!box||!rows?.length)return;
      const w=760,h=270,pad={l:55,r:18,t:18,b:38};
      const vals=rows.map(r=>Number(r[key])).filter(Number.isFinite);
      if(!vals.length)return;
      const min=Math.min(0,...vals),max=Math.max(...vals),span=(max-min)||1;
      const x=i=>pad.l+i*(w-pad.l-pad.r)/Math.max(1,rows.length-1);
      const y=v=>h-pad.b-(v-min)/span*(h-pad.t-pad.b);
      let marks='';
      for(let k=0;k<=4;k++){const v=min+span*k/4, yy=y(v);marks+=`<line x1="${pad.l}" y1="${yy}" x2="${w-pad.r}" y2="${yy}" stroke="rgba(130,170,205,.18)"/><text x="${pad.l-8}" y="${yy+4}" text-anchor="end" fill="#9db5cc" font-size="11">${fmtFallback(v)}%</text>`;}
      const points=rows.map((r,i)=>`${x(i)},${y(Number(r[key]))}`).join(' ');
      let shape=type==='bar'?rows.map((r,i)=>{const bw=Math.max(2,(w-pad.l-pad.r)/rows.length*.65),xx=pad.l+i*(w-pad.l-pad.r)/rows.length;return `<rect x="${xx}" y="${y(Number(r[key]))}" width="${bw}" height="${Math.max(1,h-pad.b-y(Number(r[key])))}" fill="${color}" opacity=".78"><title>${r.year}: ${fmtFallback(r[key])}%</title></rect>`}).join(''):`<polyline points="${points}" fill="none" stroke="${color}" stroke-width="2.8"/>`+rows.map((r,i)=>`<circle cx="${x(i)}" cy="${y(Number(r[key]))}" r="3" fill="${color}"><title>${r.year}: ${fmtFallback(r[key])}%</title></circle>`).join('');
      box.innerHTML=`<div class="fallback-title">${label}</div><svg viewBox="0 0 ${w} ${h}" role="img" aria-label="${label}">${marks}${shape}<text x="${pad.l}" y="${h-9}" fill="#9db5cc" font-size="11">${rows[0].year}</text><text x="${w-pad.r}" y="${h-9}" text-anchor="end" fill="#9db5cc" font-size="11">${rows[rows.length-1].year}</text></svg>`;
    };
    if(typeof GDP_ROWS!=='undefined'&&typeof INFLATION_ROWS!=='undefined'){
      makeFallback('eco-gdp-chart',GDP_ROWS,'gdp','Tăng trưởng GDP Việt Nam (%)','#35d8ff');
      makeFallback('eco-inf-chart',INFLATION_ROWS,'inflation','Lạm phát Việt Nam (%)','#ffb454','bar');
      const infMap=new Map(INFLATION_ROWS.map(r=>[r.year,r.inflation]));
      const both=GDP_ROWS.filter(r=>infMap.has(r.year)).map(r=>({year:r.year,gdp:r.gdp,inflation:infMap.get(r.year)}));
      makeFallback('eco-combo-chart',both,'gdp','GDP và lạm phát (GDP)','#35d8ff');
      const stage=[['1996–2007',1996,2007],['2008–2012',2008,2012],['2013–2019',2013,2019],['2020–2024',2020,2024]];
      const avg=(a,k)=>a.reduce((s,r)=>s+Number(r[k]),0)/Math.max(1,a.length);
      const stageRows=stage.map(([label,a,b])=>{const z=both.filter(r=>r.year>=a&&r.year<=b);return {year:label,gdp:avg(z,'gdp'),inflation:avg(z,'inflation')}});
      makeFallback('eco-stage-chart',stageRows,'gdp','GDP trung bình theo giai đoạn (%)','#35d8ff');
    }
    document.querySelectorAll('.canvas-box').forEach(box=>{if(!box.innerHTML.trim())box.innerHTML='<div class="chart-load-error">Biểu đồ tương tác cần kết nối Internet để tải thư viện Chart.js.</div>';});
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
  $('eco-apply').addEventListener('click',drawEconomy);
  $('eco-reset').addEventListener('click',()=>{$('eco-from').value=1985;$('eco-to').value=2024;drawEconomy()});
  $('eco-zoom-reset').addEventListener('click',()=>[gdpChart,infChart,comboChart,stageChart].forEach(c=>c&&c.resetZoom()));
  drawEconomy();
})();

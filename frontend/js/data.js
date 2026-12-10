'use strict';
window.WisnuData=(()=>{
 const months=['Januari','Februari','Maret','April','Mei','Juni','Juli','Agustus','September','Oktober','November','Desember'];
 function csv(text){let rows=[],row=[],s='',quoted=false;for(let i=0;i<text.length;i++){let c=text[i];if(c==='"'){if(quoted&&text[i+1]==='"'){s+='"';i++;}else quoted=!quoted;}else if(!quoted&&c===','){row.push(s.trim());s='';}else if(!quoted&&(c==='\n'||c==='\r')){if(c==='\r'&&text[i+1]==='\n')i++;row.push(s.trim());if(row.some(Boolean))rows.push(row);row=[];s='';}else s+=c;}if(quoted)throw Error('Kutipan CSV tidak lengkap.');row.push(s.trim());if(row.some(Boolean))rows.push(row);return rows;}
 function parse(text,type){const rows=csv(text.replace(/^\uFEFF/,''));const h=rows.findIndex(r=>r.slice(1,13).every((v,i)=>v.toLowerCase()===months[i].toLowerCase())&&r.length>=13);if(h<2)throw Error('Header bulan Januari–Desember tidak ditemukan.');const year=Number(rows[h-1].find(v=>/^20\d{2}$/.test(v)));if(!year)throw Error('Tahun tidak ditemukan.');if(!rows[h-2].join(' ').toLowerCase().includes('provinsi '+type))throw Error('Jenis CSV tidak cocok dengan pilihan asal/tujuan.');let records=[],seen=new Set();for(const r of rows.slice(h+1)){let province=r[0].trim().toUpperCase();if(!province||province==='INDONESIA')continue;if(seen.has(province))throw Error('Provinsi duplikat: '+province);seen.add(province);for(let i=0;i<12;i++){let v=r[i+1];if(v===''||v==='-')continue;if(v===undefined||!/^\d+$/.test(v)||!Number.isSafeInteger(Number(v)))throw Error('Nilai tidak valid: '+province+' '+months[i]);records.push({year,month:i+1,province,value:Number(v)});}}if(!records.length)throw Error('Tidak ada data bulanan.');return records;}
 const store={asal:[],tujuan:[]}; const sum=r=>r.reduce((a,x)=>a+x.value,0);const rank=r=>Object.entries(r.reduce((o,x)=>(o[x.province]=(o[x.province]||0)+x.value,o),Object.create(null))).sort((a,b)=>b[1]-a[1]);
 function validate(records){if(!Array.isArray(records))throw Error('Respons API harus berupa records array.');const seen=new Set();return records.map(r=>{if(!Number.isInteger(r.year)||r.year<1900||r.year>2100||!Number.isInteger(r.month)||r.month<1||r.month>12||typeof r.province!=='string'||!r.province.trim()||r.province.trim().toUpperCase()==='INDONESIA'||!Number.isSafeInteger(r.value)||r.value<0)throw Error('Record API tidak valid.');const province=r.province.trim().toUpperCase(),key=[r.year,r.month,province].join('|');if(seen.has(key))throw Error('Record API duplikat.');seen.add(key);return {...r,province};});}
 const DEFAULT_API='https://dashboard-wisnu.vercel.app';let base=DEFAULT_API;try{base=localStorage.getItem('wisnu.v1.api')||DEFAULT_API}catch{};
 function setBase(raw){if(raw){const u=new URL(raw);if(!['http:','https:'].includes(u.protocol)||u.username||u.password||u.search||u.hash)throw Error('URL API tidak valid.');base=u.href.replace(/\/$/,'');}else base='';try{localStorage.setItem('wisnu.v1.api',base)}catch{}}
 async function request(path,options={}){if(!base)throw Error('API belum diatur.');const r=await fetch(base+path,{...options,cache:'no-store',signal:AbortSignal.timeout(12000)});if(!r.ok)throw Error('API HTTP '+r.status+(r.status===500?' — periksa koneksi database backend.':''));return r.json();}
 function adaptDashboard(response){
  if(!response||!Array.isArray(response.data))throw Error('Respons /api/dashboard tidak memiliki array data.');
  const groups={asal:[],tujuan:[]};
  for(const r of response.data){
   if(typeof r.provinsi!=='string'||!r.provinsi.trim()||!Number.isInteger(r.tahun)||!Number.isInteger(r.bulan)||r.bulan<1||r.bulan>12)throw Error('Dimensi record API tidak valid.');
   const province=r.provinsi.trim().toUpperCase();if(province==='INDONESIA')continue;
   for(const side of ['asal','tujuan']){
    const key='jumlah_perjalanan_'+side;
    if(!Object.prototype.hasOwnProperty.call(r,key))throw Error('Kolom API tidak ditemukan: '+key);
    const value=r[key];if(value===null)continue;
    groups[side].push({year:r.tahun,month:r.bulan,province,value});
   }
  }
  return {asal:validate(groups.asal),tujuan:validate(groups.tujuan)};
 }
 async function load(){const response=await request('/api/dashboard');const {asal,tujuan}=adaptDashboard(response);store.asal=asal;store.tujuan=tujuan;}

 return {months,parse,store,sum,rank,validate,adaptDashboard,setBase,request,load,get base(){return base}};
})();

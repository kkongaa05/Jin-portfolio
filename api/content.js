const {getDoc,imageUrl}=require('../lib/portfolio.cjs');
module.exports=async(req,res)=>{
 res.setHeader('Cache-Control','no-store');
 if(req.method!=='GET')return res.status(405).end();
 try{const {document}=await getDoc('published');document.images=Object.fromEntries(Object.entries(document.images).map(([k,v])=>[k,imageUrl(v)]));return res.json(document);}
 catch(e){console.error(e.message);return res.status(503).json({error:'Content unavailable'});}
};

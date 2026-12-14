"use strict";
const fs=require("node:fs");
const path=require("node:path");
const {createInterface}=require("node:readline");
function summarize(){
 const result={thread:null,usage:null,local:{},ciCalls:0,toolChars:0};
 function add(m){
  if(m.type==="thread.started")result.thread=m.thread_id;
  if(m.type==="turn.completed"&&m.usage){
    const u=m.usage;
    result.usage={input:u.input_tokens,cached:u.cached_input_tokens??null,
      uncached:u.cached_input_tokens==null?null:u.input_tokens-u.cached_input_tokens,output:u.output_tokens};
  }
  const i=m.item;
  if(!i)return;
  if(m.type==="item.started"&&i.type==="mcp_tool_call"){
    if(/^local-(coder|llm|inkling)$/.test(i.server)){
      const key=i.server+"/"+i.tool;
      result.local[key]=(result.local[key]||0)+1;
    }
    if(/fetch_(commit_workflow_runs|workflow_run_jobs|workflow_job_logs)/.test(i.tool))result.ciCalls++;
  }
  if(m.type==="item.completed")result.toolChars+=(i.aggregated_output||JSON.stringify(i.result)||"").length;
 }
 return {result,add};
}
async function save(log){
 const m=summarize();
 for await(const line of createInterface({input:fs.createReadStream(log)})){
   let event;try{event=JSON.parse(line)}catch{continue}
   m.add(event);
 }
 const file=log+".usage.json";
 fs.writeFileSync(file,JSON.stringify(m.result,null,2)+"\n");
 console.log("Usage",JSON.stringify(m.result));
}
if(require.main===module){
 const name=process.argv[2];
 if(!/^run-\d+-\d+\.log$/.test(name))throw Error("Expected run-<timestamp>-<number>.log");
 save(path.resolve(__dirname,"../../logs/devlearn",name)).catch(e=>{console.error(e.message);process.exitCode=1});
}
module.exports={summarize,save};

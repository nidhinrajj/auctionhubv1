import fs from 'node:fs';

export default class AcceptanceReporter {
  constructor(){this.results=[];this.suites=new Set()}
  onBegin(_config,suite){suite.suites?.forEach(s=>this.suites.add(s.title||'Acceptance suite'))}
  onTestEnd(test,result){this.suites.add(test.parent?.title||'Acceptance suite');this.results.push({title:test.title,fullTitle:test.titlePath().join(' > '),status:result.status,duration:result.duration,error:result.error?.message||''})}
  onEnd(result){
    fs.mkdirSync('test-results',{recursive:true});
    const passed=this.results.filter(r=>r.status==='passed').length;
    const failed=this.results.filter(r=>r.status==='failed').length;
    const skipped=this.results.filter(r=>r.status==='skipped').length;
    const report={generatedAt:new Date().toISOString(),buildStatus:result.status,suites:this.suites.size,executed:this.results.length,passed,failed,skipped,tests:this.results};
    fs.writeFileSync('test-results/acceptance-report.json',JSON.stringify(report,null,2));
    const testLines=this.results.map(r=>{
      const status=r.status==='passed'?'PASS':'FAIL';
      const detail=r.error?'\n  '+r.error.replace(/\n/g,' ') : '';
      return `- ${status} — ${r.fullTitle} (${r.duration} ms)${detail}`;
    });
    const lines=['# Acceptance Test Report','',`- Generated: ${report.generatedAt}`,'- Overall build status: '+report.buildStatus,'- Test suites: '+report.suites,'- Tests executed: '+report.executed,'- Passed: '+report.passed,'- Failed: '+report.failed,'- Skipped: '+report.skipped,'','## Test Results','',...testLines,''];
    fs.writeFileSync('test-results/acceptance-report.md',lines.join('\n'));
  }
}

// @vitest-environment node
import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import config from '../../next.config';
it('excludes private learning evidence from standalone traces and Docker context',()=>{
 const excludes=config.outputFileTracingExcludes?.['/*'];
 const docker=readFileSync('.dockerignore','utf8').split(/\r?\n/);
 for(const dir of ['.local','output','sources']){
  expect(excludes).toContain(`./${dir}/**/*`);
  expect(docker).toContain(dir);
 }
});

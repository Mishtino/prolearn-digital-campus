import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
const page=readFileSync(new URL("../app/search/page.tsx",import.meta.url),"utf8");
const nav=readFileSync(new URL("../components/PublicNavigation.tsx",import.meta.url),"utf8");
test("search uses bounded public catalogue and GET form",()=>{assert.match(page,/slice\(0,120\)/);assert.match(page,/programmes\.map/);assert.match(page,/method="get"/);assert.doesNotMatch(page,/process\.env|dangerouslySetInnerHTML/);});
test("search is discoverable and excluded from indexing",()=>{assert.match(nav,/href="\/search"/);assert.match(page,/index:false/);});

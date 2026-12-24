import {guard} from './codex.mjs'
export function contextPrompt(cfg,i){
 const b=cfg.board,row=b.rows[i]
 return guard+'请只用一次内置image_gen生成一张独立的高端生活摄影广告主图，1:1正方形。第一张是该商品唯一的真实依据，第二张只是生活环境氛围参考。保持产品完整原有角度与识别特征，让买家看见这个商品在生活中起到什么作用。与人物和生活环境同一画面，主体占画面宽度约60%，清晰完整，背景克制虚化。禁止分栏、缩略图、白底贴图或另一个产品。选择一个与上个近景不同的真实使用瞬间，务必明确商品与任务的关系。商品自然放在有支撑的表面，主体可位于前景，成人的局部动作在后方或侧面，必要时只接触一个确实可见的部位。例如夹子要两个夹尖真实靠拢食物，分格放入少量不同的物件不能遮住隔板。不得臆造新结构、打开未见开合、悬空、强行装配、用未知配件或额外同类产品。若示意图中物体悬空，在实景中把各件并列平放，不得悬空。包装或套组所有零部件齐全可数。手、道具不能遮住原标和关键结构。严格保留原图的文字、浮雕、花纹、五金和形状方向，不能把模糊商标改成新字。照顾色温和接触阴影，构图有层次，像真实杂志生活摄影。'+
 '文案只排两层，标题粗体醒目，副句约一半字号，避开商品与人物，全部文字距四边至少12%，在左上或左下净区。使用'+cfg.language+'。以下是原案文字。如果场景标题或副句和商品关系弱，可根据可见结构重写为8字内标题和14字内副句，表达商品怎样帮到买家，句子自然。不能编造规格、随赠、功效、材质或性能。禁止引入任何其他广告文字或代码。完成后据实核对并只返回“画面记录｜实际标题／实际副句｜本品与使用情境”，若不能核实标待核。'+JSON.stringify({商品:cfg.name,资料:cfg.brief,可见:b.campaign.facts,不可臆造:b.campaign.unknown,结构:b.item?.anchors,标题:row.head,副句:row.sub,保持原片机位并匹配承托面及光向:b.campaign.visual,日常场景:b.campaign.context,避免重复:b.rows[i-2]?.scene,文字颜色:b.sales?.ink,点缀:b.sales?.accent})
}
export function contextJudge(cfg){
 return guard+'只做选图，不调用生图。第1张是唯一实物照，第2张是已排版的场景图，第3张是复拍候选。逐一核对可见原标文字、图案、颜色、五金、隔板、两端、连接点、支撑、方向、数量和手指。实物标识或结构有改动、关键处看不清、凭空推断赠品与性能、悬空、结构不明、明显错字或严重裁切，均不通过。不因精美而降低要求。候选必须真实体现本商品对一项任务的作用，并且比第二张更清楚，文字必须符合原图证据。只有看到可靠证据才能通过，有疑问布尔值用false。只回JSON {"identity":true,"contact":true,"benefit":true,"copy":true,"better":true,"head":"逐字抄录候选主标题","sub":"逐字抄录候选副句","reason":"核对关键点，限60字"}。identity=结构原标一致，contact=真实接触或安放与支撑，benefit=实际可见利益，copy=清晰真实文字，better=更有助于选择本款。'+JSON.stringify({商品:cfg.name,可见:cfg.board.campaign.facts,待核:cfg.board.campaign.unknown})
}
export function readChoice(answer){
 const obj=JSON.parse(answer.slice(answer.indexOf('{'),answer.lastIndexOf('}')+1))
 const keys=['identity','contact','benefit','copy','better']
 if(!keys.every(k=>typeof obj[k]==='boolean')||typeof obj.reason!=='string'||!obj.reason.trim())throw Error('缺少结构或场景核验')
 const clean=s=>typeof s==='string'?s.trim().slice(0,90):''
 const head=clean(obj.head),sub=clean(obj.sub)
 const use=keys.every(k=>obj[k])&&!!head&&!!sub&&head.length<=12&&sub.length<=18&&!/[<>\n\r%]|百分百|第一名|无敌|全网|绝对|实测|永久/.test(head+sub)
 return {use,head,sub,reason:clean(obj.reason),...Object.fromEntries(keys.map(k=>[k,obj[k]]))}
}
export function placementJudge(cfg){
 return contextJudge(cfg)+'第三张是原片抠图放入同一生活环境的候选，不能因为同源就默认通过。优先核对白色部件有无破洞，提手间隙是否残留白块，脚轮或底边是否接触同一支撑面，比例、透视、光线、手部和遮挡是否自然。人和商品不必接触，只要支撑合理且具体选用价值更清楚即可。悬浮、尺度冲突、错误地把倒挂或俯拍商品直立在桌面一律不采用。'
}

export function denseArtwork(board){
 return /浮雕|满版印花|提花|等高线|复杂纹样|刺绣|印花图案/.test([board.item?.anchors,board.campaign?.facts].join(' '))
}
export function sceneWinner(board,placement,generated){
 if(placement?.use)return 'anchor'
 if(!denseArtwork(board)&&generated?.use)return 'generated'
 return 'layout'
}

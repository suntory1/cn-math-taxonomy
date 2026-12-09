# 冀教版小学数学：目录来源与知识点对应

核对日期：2026-12-09。共找到 12 册官方电子教材目录，建立 230 / 297 个现有小学数学知识点的**目录级概念关联草稿**；67 个未对应的知识点保留为「该版本暂未覆盖」。

本项目的数据库是 `data/*.json`。本次新增 `data/mappings/jijiao-math.json`，保留原知识点、题库和先修边，不收录教材全文、出版社原题或整书扫描。网站档案、图谱与诊断的「数学册次」可选冀教版，支持六三制一至六年级。

## 来源与版本

来源为[国家中小学智慧教育平台电子教材](https://basic.smartedu.cn/tchMaterial)，当前[资源版本索引](https://s-file-1.ykt.cbern.com.cn/zxx/ndrs/resources/tch_material/version/data_version.json)的 module_version 为 `493379552`。逐册目录图 URL、SHA-256 与已对应目录条目见 [来源清单](jijiao-primary-math-sources.json)。书名含「根据2022年版课程标准修订」的九册记录为修订版；四下、五下、六下封面为教育部审定2013，仍按旧版记录，不将它们标成修订版。

| 册次 | 平台当前版本 | 已对应知识点 | 官方电子教材 |
| --- | --- | ---: | --- |
| 一上 | 2022课标修订（资源标题标记） | 26 | [查看](https://basic.smartedu.cn/tchMaterial/detail?contentType=assets_document&contentId=dc10c400-3f13-4856-867d-87659e985049&catalogType=tchMaterial&subCatalog=tchMaterial) |
| 一下 | 2022课标修订（资源标题标记） | 15 | [查看](https://basic.smartedu.cn/tchMaterial/detail?contentType=assets_document&contentId=d81f9c58-1e8e-47db-87e5-6ebff77e18e2&catalogType=tchMaterial&subCatalog=tchMaterial) |
| 二上 | 2022课标修订（资源标题标记） | 21 | [查看](https://basic.smartedu.cn/tchMaterial/detail?contentType=assets_document&contentId=8f7a0e3f-eca0-445a-a5db-7b4981d5acd4&catalogType=tchMaterial&subCatalog=tchMaterial) |
| 二下 | 2022课标修订（资源标题标记） | 24 | [查看](https://basic.smartedu.cn/tchMaterial/detail?contentType=assets_document&contentId=b177c707-3c24-4190-866a-1259209a28d1&catalogType=tchMaterial&subCatalog=tchMaterial) |
| 三上 | 2022课标修订（资源标题标记） | 18 | [查看](https://basic.smartedu.cn/tchMaterial/detail?contentType=assets_document&contentId=b74494d2-c132-4897-a9a1-bb6a4c04e664&catalogType=tchMaterial&subCatalog=tchMaterial) |
| 三下 | 2022课标修订（资源标题标记） | 24 | [查看](https://basic.smartedu.cn/tchMaterial/detail?contentType=assets_document&contentId=1a7e201b-1ba9-43f2-9289-4126ccd818c3&catalogType=tchMaterial&subCatalog=tchMaterial) |
| 四上 | 2022课标修订（资源标题标记） | 14 | [查看](https://basic.smartedu.cn/tchMaterial/detail?contentType=assets_document&contentId=cec9d1c2-f4d0-4f73-a971-66f03259f894&catalogType=tchMaterial&subCatalog=tchMaterial) |
| 四下 | 旧版，教育部审定2013 | 16 | [查看](https://basic.smartedu.cn/tchMaterial/detail?contentType=assets_document&contentId=3e5626c3-d58f-4d72-a289-58d503ee8f15&catalogType=tchMaterial&subCatalog=tchMaterial) |
| 五上 | 2022课标修订（资源标题标记） | 23 | [查看](https://basic.smartedu.cn/tchMaterial/detail?contentType=assets_document&contentId=359bf8fb-c7fe-425f-a070-c5b6def6e5d8&catalogType=tchMaterial&subCatalog=tchMaterial) |
| 五下 | 旧版，教育部审定2013 | 16 | [查看](https://basic.smartedu.cn/tchMaterial/detail?contentType=assets_document&contentId=b1debf81-3263-4320-837e-b11cec5b0c3d&catalogType=tchMaterial&subCatalog=tchMaterial) |
| 六上 | 2022课标修订（资源标题标记） | 22 | [查看](https://basic.smartedu.cn/tchMaterial/detail?contentType=assets_document&contentId=3ee210a5-1077-4208-bd6f-677536597f27&catalogType=tchMaterial&subCatalog=tchMaterial) |
| 六下 | 旧版，教育部审定2013 | 11 | [查看](https://basic.smartedu.cn/tchMaterial/detail?contentType=assets_document&contentId=eeffa796-f99c-4223-89c4-0e07eba4be60&catalogType=tchMaterial&subCatalog=tchMaterial) |

## 在网站中使用

1. 打开「档案」，添加或编辑孩子，把「数学册次」设为「冀教版」。这个选择会保存在该孩子档案中；仅改上方教材备注不会改变册次。
2. 「知识图谱」也可直接用「数学册次」下拉框切换，再按年级查看目录；「诊断」支持一至六年级的整年级、整册和整章目标。
3. 要测下册，先把「学习进度」设为「下学期」或「已学完全年」。未对应的点仍可单点诊断，但不混入某册目标池。

数据仍是共用知识点和题库，新增的是教材目录对应关系。首页总数、学习路径和期末计划未接入版本投影，仍按原知识点册次组织。

## 验证

`npm test` 包含目录来源、十二册覆盖、旧版标记、六年级边界和档案备份检查。构建后，`tests/test_jijiao_browser.js` 在真实浏览器验证冀教/沪教切换、六下实际诊断目标、映射失败后的保留选择及重试、混合档案的章节显示。运行方式与 `tests/test_selfhost_browser.js` 相同，设置 `BASE_URL` 和 `CHROME`；两组浏览器检查均已通过。

## 对应规则与限制

- 单元、可见小节和印页来自目录原图；知识点与相关单元的对应由本 fork 推断，仍须教师核对，`status` 保持 `draft`。它不是逐页验证、首次教学位置或完全等价教材的声明。
- 不直接平移人教版的年级：例如认识平面图形关联到二上「认识图形（二）」；周长关联到四上「周长」；扇形统计图关联到六上「百分数与扇形统计图」。
- 一条知识点至多一个关联位置。当前可取得的旧版与修订版存在重复教学，例如五下旧版与六上修订版均有分数乘除；这里保留较早已核目录中的相关单元，并在旧版条目注明版本。实际班级的最新下册可能不同，须对照手中的书。
- 跨小节的知识点只挂单元：例如「2~6的乘法口诀」横跨该书「2~5」和「6~9」两节，不把它整体挂到仅含2~5的一节。
- 没有明确目录依据的细粒度内容和人教版专有活动不硬填。例如因数倍数、运算律、方程、比例尺等尚需核正文；未对应不等于冀教版没有教这些知识。
- 网站先修回溯仍使用共用图谱，按册诊断仅选已对应目标。未覆盖点仍可单独诊断；缺少对应时不显示人教版册次。首页数字和期末计划继续按原人教版年级统计，期末计划不代表冀教版组卷。

## 数据源核验中的两个问题

1. 旧 `details/<contentId>.json` 可能仍是2023年元数据，而当前资源索引已更新到2026年的修订版。此次以当前索引中的预览目录图为依据，未把旧详情页当成新版依据。
2. 四上索引的 `preview.Slide6` 混入旧转码目录，内容是旧版「升和毫升」。已核对与当前封面、目录第一页同一转码目录的第6图，实际为「认识更大的数」后续及「周长」「平均数」；来源清单记录了修正。

## 暂未对应的知识点

| ID | 名称 |
| --- | --- |
| cnm_p049 | 认识东、南、西、北 |
| cnm_p062 | 时、分、秒的进率 |
| cnm_p219 | 数量间的乘除关系 |
| cnm_p066 | 加法的估算 |
| cnm_p222 | 长方体纸盒的展开 |
| cnm_p224 | 等量代换 |
| cnm_p081 | 集合图里的重叠 |
| cnm_p095 | 搭配问题 |
| cnm_p082 | 东北、东南、西北、西南 |
| cnm_p236 | 1亿有多大 |
| cnm_p233 | 用估算解决问题 |
| cnm_p111 | 常见数量关系 |
| cnm_p230 | 加法模型 |
| cnm_p231 | 乘法模型 |
| cnm_p234 | 用尺规画平行线 |
| cnm_p235 | 寻找宝藏 |
| cnm_p131 | 鸡兔同笼 |
| cnm_p110 | 四则运算各部分间的关系 |
| cnm_p114 | 加法交换律和结合律 |
| cnm_p115 | 乘法交换律和结合律 |
| cnm_p116 | 乘法分配律 |
| cnm_p117 | 用运算律简便计算 |
| cnm_p144 | 等式的性质 |
| cnm_p098 | 公顷和平方千米 |
| cnm_p239 | 有趣的密铺 |
| cnm_p143 | 方程的意义 |
| cnm_p145 | 解简易方程 |
| cnm_p146 | 列方程解决实际问题 |
| cnm_p151 | 植树问题 |
| cnm_p152 | 根据三个方向辨认物体 |
| cnm_p153 | 因数和倍数 |
| cnm_p154 | 2和5的倍数的特征 |
| cnm_p155 | 3的倍数的特征 |
| cnm_p156 | 奇数和偶数 |
| cnm_p157 | 质数和合数 |
| cnm_p158 | 最大公因数 |
| cnm_p159 | 最小公倍数 |
| cnm_p176 | 找次品 |
| cnm_p241 | 体育中的数学 |
| cnm_p203 | 折扣 |
| cnm_p204 | 利率 |
| cnm_p244 | 探索图形 |
| cnm_p245 | 怎样通知最快 |
| cnm_p247 | 分数、小数混合运算及运算律 |
| cnm_p216 | 鸽巢问题 |
| cnm_p212 | 比例尺 |
| cnm_p249 | 图形的放大与缩小 |
| cnm_p250 | 自行车里的数学 |
| cnm_p256 | 解决含有多余信息的问题 |
| cnm_p259 | 用连减解决问题 |
| cnm_p267 | 设计导游路线 |
| cnm_p268 | 解决连续两问的问题 |
| cnm_p271 | 数独游戏 |
| cnm_p272 | 连环画分享会 |
| cnm_p060 | 简单的变化规律 |
| cnm_p273 | 我的时间小书 |
| cnm_p277 | 用圆规比较线段的长短 |
| cnm_p279 | 估测距离 |
| cnm_p281 | 剪纸 |
| cnm_p283 | 拼图游戏 |
| cnm_p288 | 数墙 |
| cnm_p289 | 组算式 |
| cnm_p290 | 20以内加减法表的整理 |
| cnm_p293 | 幻方 |
| cnm_p294 | 树状算图与正推逆推 |
| cnm_p295 | 自然数 |
| cnm_p200 | 数与形 |

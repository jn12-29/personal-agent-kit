# Logging and Artifacts for Research Code

## 目标

实验结果必须能够追溯到产生它的真实运行条件。Logging、config、checkpoint、cache 和 artifact 只保存解释、比较和复现实验所需的信息。

## 1. 每个正式 run 必须有明确身份

记录所有会影响结果解释或复现的条件，包括实际使用的 model、dataset、method、checkpoint、seed、dtype、backend 和其他实验参数。

必须保存 resolved config，使默认值、override 和最终生效参数可直接确认。

需要后续程序化比较的数据必须使用结构化格式保存，不得只存在终端输出或自由文本日志中。

## 2. 日志只记录有研究意义的运行状态

Training 和 evaluation 日志只记录用于判断运行状态、解释结果或比较实验的信息。

不同 run 需要比较的 metric 和 metadata 必须使用一致字段。

不得为了日志完整记录大量无用途的 tensor、内部状态或系统事件。

## 3. Checkpoint 和 artifact 必须保持来源明确

Checkpoint、prediction、embedding、KV、metric、figure 和其他实验 artifact 必须能够关联到其 run 和生成条件。

Checkpoint 只保存当前训练、恢复或推理实际需要的 state。保存频率由训练成本和研究需求决定。

昂贵或难以重建的 artifact 必须保留足够的 provenance 和 identity，防止错误复用或来源混淆。

## 4. Cache identity 必须覆盖真实语义

Cache key 必须包含所有会改变缓存内容语义的输入条件。

任何两个语义不同的计算不得因为 key 相同而共享 cache。跨实验复用的昂贵 cache 必须能够追溯其生成条件。

不得为了低概率 filesystem corner case 引入与实际风险无关的复杂缓存协议。

## 5. 文件组织必须便于定位和程序化使用

Run、config、metrics、checkpoint 和 artifact 必须具有稳定、明确的关联关系。

沿用项目已有的清楚目录和日志方案。命名只承担必要标识，更复杂的实验 metadata 放入结构化 config 或 result 文件。

不得为了目录规范、命名规范或 logging 本身引入大型管理层。

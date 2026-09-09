# End-to-End Experiment Workflow

## 适用范围

仅用于需要从研究问题推进到实验运行、结果检查或分析的任务。局部代码修改不执行完整流程。

## 1. 明确实验问题

开始前明确：

- 要验证的 hypothesis 或 claim；
- baseline 和对比对象；
- 实验变量与固定条件；
- metric；
- 什么结果能够回答当前问题。

不得自行扩展研究问题。

## 2. 理解并规划真实实验路径

先找到现有代码中的真实执行路径，包括输入、方法执行、训练或推理、评估和结果输出。

优先沿已有路径扩展。存在多个 model、dataset、method、seed 或其他实验维度时，先明确实验组合、共享设置和结果比较关系。

先完成一条贯通真实输入、方法、评估和结果输出的最小完整实验路径，再加入其他组合。

架构设计读取 `research-architecture.md`。

## 3. 实现并验证可运行路径

实现必须保持实验语义与设计一致。现有结构无法支持当前实验时，在相关范围内重构。

先用低成本方式确认真实路径能够正确执行，再进行正式实验。测试与验证策略读取 `testing.md`。

涉及性能或系统实现时读取 `performance-and-systems.md`。

## 4. 运行、比较和迭代实验

正式实验必须使用能够回答当前研究问题的配置和规模。

涉及比较时，baseline 与新方法必须使用一致的 evaluation semantics，研究设计明确要求的差异除外。

每轮实验都应能够对应到明确的实验条件和结果。发现异常时先判断实现、配置、数据和运行状态，再解释研究结果。

实验记录、checkpoint 和 artifact 读取 `logging-and-artifacts.md`。

## 5. 分析和交付结果

必须区分：

- implementation behavior；
- experimental observation；
- scientific interpretation。

代码路径成功执行不证明方法有效，单次结果不证明稳定趋势。

结果聚合、统计、table 和 figure 读取 `plotting-and-analysis.md`。

交付时说明实际实现、运行条件、主要结果、尚未验证的内容和相关 artifact。

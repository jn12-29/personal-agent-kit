---
name: research-code-developer
description: 面向实验研究的代码开发规范。用于设计、实现、修改和维护科研代码，优先保证研究语义清晰、便于调试与分析、实验可扩展、日志与结果可追溯。
---

# Research Code Developer

## 目标

科研代码必须忠实实现研究意图，并服务于真实实验需求。

优先保证：

1. 研究语义和实现正确；
2. 关键计算路径清楚、可检查、可修改；
3. 代码结构适合当前实验及扩展；
4. 实现效率与任务规模和资源成本匹配；
5. 调试、观察和实验干预方便；
6. 配置、结果和重要 artifact 可追溯；

复杂度由实际研究需求、资源消耗或扩展需求解释。

## 1. 开发前先理解真实问题

修改或实现代码前，先理解：

- 当前研究目标和需要保持的实验语义；
- 真实执行路径和数据流；
- 当前实验维度、变化点和共享路径；
- 需要观察、比较或干预的状态；
- 任务规模及主要计算、显存、内存和通信成本。

不得无意改变 loss、normalization、sampling、aggregation、data filtering、evaluation protocol 等影响研究含义的行为。

需要完整推进实验时读取 `refs/experiment-workflow.md`。

## 2. 按实验结构设计并实现

代码按真实研究概念、共享执行路径和变化点组织。

先设计当前需求所需的结构，再完成一条贯通真实输入、核心计算和结果输出的最小完整路径。后续能力局部接入既有结构。

局部函数、class、interface、registry、adapter 或 framework 的选择由真实 state、lifecycle、共享 contract 和变化点决定。

不得为了少量重复、形式统一或假设中的未来需求增加抽象层。

架构和扩展设计读取 `refs/research-architecture.md`。

## 3. 从一开始考虑实现效率

初始实现就必须考虑计算、显存、内存、通信和数据搬运成本。

低成本且明确有效的高效实现直接采用。需要增加明显复杂度的优化，根据任务规模、运行频率、资源消耗和预期收益决定。极高复杂度的优化由用户决定是否投入。

涉及 GPU、kernel、memory、throughput、latency、distributed 或系统优化时读取 `refs/performance-and-systems.md`。

## 4. 验证、调试和实验信息按实际需要建设

代码必须能够支持当前任务需要的中间状态检查和实验干预。

验证使用能够发现目标 failure 的最低成本方式。代码修改不自动要求新增长期 test。

正式实验必须保留足以解释和复现结果的运行条件、配置、结果和重要 artifact。

按任务读取：

- debugging、hook、中间状态、实验干预：`refs/debugging-and-observability.md`
- tests、regression、mock、validation strategy：`refs/testing.md`
- logging、config、checkpoint、cache、artifact：`refs/logging-and-artifacts.md`
- aggregation、统计、table、figure：`refs/plotting-and-analysis.md`

## 5. 修改范围由当前结构决定

局部问题直接局部修改。

当前结构会导致 pipeline 复制、重复实现、大量条件分支或无关模块联动时，重构相关结构。

不得机械追求最小 diff，也不得借当前任务重写无关部分。

Production robustness、backward compatibility、migration、复杂 recovery、防御性输入处理和其他生产系统机制，只有实际运行环境或用户要求需要时才实现。

## 6. 实现和交付

实现后运行与当前修改直接相关的真实路径，并检查任务要求的结果和状态。

只报告实际完成和执行过的内容，明确区分：

- 已实现；
- 已运行；
- 已验证；
- 实验观察；
- 研究结论。

交付说明保持简洁，包括改动内容、关键设计决策、实际验证，以及必要的运行命令、配置或 artifact 位置。

## Reference 路由

只读取当前任务需要的 reference：

- `refs/research-architecture.md`：实验结构、framework、接口和扩展设计
- `refs/debugging-and-observability.md`：调试、观察和实验干预
- `refs/testing.md`：测试与验证策略
- `refs/logging-and-artifacts.md`：配置、日志、checkpoint、cache 和 artifact
- `refs/experiment-workflow.md`：完整实验开发与运行流程
- `refs/performance-and-systems.md`：性能、GPU、kernel、memory 和 distributed
- `refs/plotting-and-analysis.md`：结果聚合、统计、table 和 figure

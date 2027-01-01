# Performance and Systems Work in Research Code

## 目标

从实现开始就考虑时间、显存、内存、通信和数据搬运成本，在不破坏研究语义的前提下选择合理的实现效率。

## 1. 效率必须进入初始实现决策

便宜、明确且不会显著增加复杂度的高效实现必须直接采用。不得先写明显低效路径，再把基础效率问题留到以后处理。

典型包括避免：

- 不必要的数据复制和 materialization；
- 重复计算；
- 无意义的 CPU-GPU transfer；
- 不必要的 synchronization；
- 明显多余的 kernel launch；
- 可直接 batch / vectorize 却逐项执行；
- 已有成熟高效算子可以完成却使用明显低效实现。

需要增加明显实现复杂度的优化，根据任务规模、运行频率、资源消耗和预期收益决定。

会显著增加开发成本、维护成本或架构复杂度的极端优化，由用户决定是否实现。

## 2. 复杂优化必须基于真实成本

需要进一步优化时，先明确目标，例如 latency、throughput、peak memory、communication 或 end-to-end runtime。

使用代表性 workload 和实际 profiler 定位主要成本。不得仅根据代码外观或直觉进行复杂优化。

优化投入必须与实际资源消耗和预期收益匹配。

## 3. 优化必须保持研究语义

Kernel、precision、batching、memory、compilation、cache 和 distributed 改动必须确认是否改变实际计算语义。

重点关注 precision、reduction、mask、sampling、gradient、batch / sequence semantics 和 cache semantics。

正常浮点误差和低精度计算误差不单独构成问题；只有影响目标语义或研究结论的差异才需要处理。

复杂 optimized path 必须保留能够独立检查其语义的直接路径。

## 4. 系统复杂度只在需要时引入

Mixed precision、custom kernel、fused path、offload、activation checkpointing、distributed execution 等机制只有在当前任务的性能或资源需求能够解释其复杂度时才引入。

不得为尚不存在的硬件、backend、多机规模或运行模式提前实现完整系统抽象。

核心计算必须保持可定位、可单独运行和可检查。

## 5. Benchmark 必须具有可比性

性能比较必须使用一致且明确的 workload 和 measurement semantics。

必须记录会影响结论的关键条件，例如 hardware、model、dtype、batch / sequence、warmup、synchronization 和 measurement scope。

不得把输入规模、计算量或计时范围不同的结果直接作为同一性能指标比较。

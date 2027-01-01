# Debugging and Observability for Research Code

## 目标

科研代码必须支持检查真实计算过程、定位异常、观察中间状态和进行实验干预。

## 1. 按任务暴露观察和干预接口

当前任务需要检查的中间状态必须有直接访问路径，例如 hidden states、attention、KV、selection、logits、loss components、gradients 和 masks。

稳定且频繁使用的数据通过返回值或 structured auxiliary output 暴露；跨 layer 或临时 tracing 使用 hook / callback；一次性检查使用独立 debug script。

当前研究中的变化点必须能够局部替换、关闭或修改。不得为了观察或干预一个阶段复制整条 pipeline，也不得为临时调试长期扩张主 API。

## 2. 使用最小真实路径定位问题

出现异常时，将问题缩小到仍能复现目标 failure 的最小真实 workload，例如 small tensor、tiny model、few tokens、one sample、one layer 或 one step。

必须保留与 failure 相关的真实 shape、dtype、device、backend 和执行行为。不得用 mock 替代正在检查的真实计算。

## 3. 检查实际研究语义

程序能够运行不能证明计算符合研究定义。调试时只检查与当前问题相关的实际语义和 invariant，例如：

- shape、mask、normalization；
- selection、routing、aggregation；
- gradient flow；
- sample / split；
- cache identity 和 state reuse。

稳定且明确的 invariant 可以在靠近根因的位置使用 runtime assertion，使错误直接暴露。

## 4. 临时调试代码保持临时

临时 print、tensor dump、inspection branch 和 debug option 只服务当前问题。

问题定位完成后，删除失去用途的临时调试代码；具有持续研究用途的观察或干预接口可以保留。

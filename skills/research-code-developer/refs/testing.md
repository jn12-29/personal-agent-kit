# Testing Research Code

## 目标

Test 用于保护真实、重要且可能逃逸的错误，不是为每次代码修改建立 regression contract。

科研代码中，**不新增长期维护的 test 在绝大多数修改中都是正确结论**。

## 1. 先决定是否需要 test

新增长期 test 前，必须明确：

1. 要防止的具体 failure；
2. failure 对研究结果、接口、性能或重要 artifact 的实际影响；
3. 可用于判断正确性的可信 oracle；
4. 为什么更轻的验证方式不足。

无法明确这些内容时，不得新增长期 test。

验证应使用足够发现目标 failure 的最低成本方式，包括 inspection、static check、runtime assertion、manual verification、smoke test 或长期 regression test。

一次性验证代码不得进入长期 test suite。

需要长期 test 时，只测试能够暴露目标 failure 的最低层级。跨组件 failure 才扩大到 integration、service 或 workflow。

## 2. 只保护真实且有后果的 failure

长期 test 必须保护具体 failure，尤其是不会 crash、却会静默污染研究结果的问题：

- 实现路径、backend 或执行方式之间出现错误的不一致；
- 数值、梯度、计算图或聚合语义错误；
- 性能出现实质性 regression，或优化路径未达到预期复杂度、吞吐、延迟、显存或内存行为；
- identity、cache、state transition 等核心 invariant 被破坏；
- checkpoint、artifact、provenance 或 resume 状态错误；
- 已实际发生且容易复发的 bug。

禁止因为能够设想一个低概率 edge case，就新增 defensive implementation 和永久 test。

数值差异只有在超出方法本身允许的误差，并影响结果语义或研究结论时，才视为 failure；正常浮点误差和低精度计算误差不单独构成 failure。

只有 failure 在真实运行环境中存在，或会影响研究结论、复用接口、性能结论、重要 artifact 或运行状态时，才建立长期 regression protection。

## 3. Test 必须围绕 failure mechanism 设计

Test 必须直接暴露目标 failure，并使用可信 oracle。优先使用独立实现、简单 reference path、数学或领域 invariant、已知 bug 的最小复现；禁止复制 production logic 生成 expected result。

只断言暴露目标 failure 所需的 observable behavior。不得固定与目标 failure 无关的内部调用、snapshot、error text、文件布局或序列化细节。

被测 failure 涉及 model、tensor shape、dtype、device、state 或 lifecycle 等会影响测试的约束时，必须保留这些真实约束。使用 small tensor、tiny real model 和真实 core object；Mock 只能用于与被测 behavior 无关的外围依赖。

选择能够暴露 failure 的最小测试层级和最小真实资源规模。多个 model、dtype、backend 或 boundary 只覆盖与 failure mechanism 相关的代表性组合，不做无意义的全组合测试。

## 4. 不得测试偶然状态

长期 test 只能保护稳定且有实际运行语义的 behavior。不得测试字段存储、当前 config literal、展示样式、默认名称、临时 schema、中间格式、private implementation detail 或一次性实验代码。

Config 只测试 parsing、precedence、normalization、validation 及 runtime consequence 等真实语义。

快速实验和 prototype 使用 smoke run、runtime assertion、manual verification 或 reproducibility check。不得用长期 test 固化快速变化的实验实现，也不得为用户未要求的旧行为建立 compatibility contract。

## 5. Test 必须随 behavior 生灭

被保护的 behavior、failure mechanism 或 migration 删除后，对应 test 必须删除。禁止为了旧 test 增加 compatibility layer。

昂贵但必要的 regression check 放入 scheduled / nightly suite。

验证报告只能描述实际执行过的检查。未运行的 test 不得表述为 passed、verified 或 validated。

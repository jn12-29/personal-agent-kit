# Research Code Architecture

## 目标

代码按真实实验维度、共享执行路径和变化点组织。每个架构层必须对应当前存在的共享逻辑、变化点或生命周期。

## 1. 先识别实验结构

系统化实验开始前，明确真实变化维度，以及它们之间的组合关系、共享执行流程和独立实现点。

实现前确定共享路径和变化点，并先完成一条贯通真实输入、核心计算和结果输出的端到端路径。后续 model、dataset、method、metric 或 backend 必须局部接入既有结构，不得复制整条 pipeline。

## 2. 抽象必须对应稳定语义

接口、模块和对象必须对应稳定的研究概念、执行职责或重复出现的变化点。没有稳定 contract 的少量重复代码不得单独建立抽象。

无持久 state 的局部计算使用函数；存在持久 state、生命周期或资源管理时使用 class；稳定的接口差异反复出现时才使用 adapter。

禁止空 base class、纯转发 wrapper、多层 factory，以及没有实际使用者的扩展接口。

## 3. Framework 只统一真实共享路径

多个实验维度需要系统组合并共享执行逻辑时，使用统一 runner、evaluation、artifact、loading 等基础设施。

新增 method、model、dataset、metric、ablation 或 backend 必须保持局部，不得修改大量无关代码。

核心算法必须能沿直接调用路径阅读和执行。理解一个 method 不应依赖追踪多层 registry、factory、wrapper 或 orchestration。

## 4. Config 只承载实验选择

Config 保存实验选择和影响实验语义的参数。每次运行保存 resolved config。

同一参数在 CLI、配置文件和 Python 中必须具有一致语义。不得用大量 config flag 代替明确的组件和执行路径。

核心 method、stage 和 tiny case 必须能够脱离完整 experiment runner 单独调用。

## 5. 按当前结构决定修改范围

修改现有代码前，先定位相关执行路径、数据流和已有抽象。

局部问题直接局部修改。新增需求会导致 pipeline 复制、分支持续增加或大量无关文件同时修改时，先重构相关结构。

不以最小 diff 为目标。重构只覆盖当前需求涉及的结构。

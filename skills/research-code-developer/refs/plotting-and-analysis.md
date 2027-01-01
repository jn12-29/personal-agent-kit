# Plotting and Result Analysis

## 目标

结果分析和可视化必须忠实表达实验数据及其统计语义，并能够追溯到原始结果。

## 1. 分析必须从结构化实验结果开始

实验执行、结果分析和 figure rendering 必须分离。

Analysis code 从明确的结构化结果读取数据，不得重新运行实验、重新定义 metric，或从不透明日志中推断实验条件。

多个 model、dataset、method、seed 或 metric 必须使用一致的数据字段，使 aggregation 不依赖每个实验组合的专用逻辑。

## 2. Aggregation 必须显式表达研究语义

所有会改变结果含义的 filtering、grouping、averaging、weighting、denominator、missing value、failed run、duplicate run、seed aggregation 和 uncertainty 处理都必须在代码中明确。

只处理实际数据中存在的问题，不为不存在的情况增加形式化逻辑。

最终统计值必须能够追溯到参与计算的原始 rows 和中间 aggregation 结果。

## 3. Figure 只负责展示已经确定的数据

Plotting code 不得隐藏 metric 计算、过滤或统计逻辑。

Figure 的输入必须是已经完成语义处理的数据。复杂分析应先生成可检查的中间 table，再进入 rendering。

颜色、marker、legend、layout 和默认 filename 属于展示细节，不建立长期代码 contract。

最终 figure 必须实际查看，确认数据映射、label、legend 和布局没有明显错误。

## 4. 正式结果必须可重新生成

正式 table 和 figure 必须能够关联到输入 result、分析代码和生成配置。

重复使用的数据处理逻辑应集中实现；简单 figure 不得因此发展成通用 visualization framework。

不得让最终研究结果依赖无法定位的手工处理或临时文件。

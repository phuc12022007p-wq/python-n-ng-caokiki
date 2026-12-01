# %%
import warnings
from pathlib import Path

import numpy as np
import pandas as pd
import matplotlib.pyplot as plt
import seaborn as sns
import ipywidgets as widgets
from IPython.display import display, clear_output

warnings.filterwarnings("ignore")
sns.set_theme(style="whitegrid", context="notebook")

# thư mục chứa file dữ liệu: cùng thư mục với script/notebook
BASE = Path(__file__).resolve().parent if "__file__" in globals() else Path.cwd()

# %%
def find_csv(pattern):
    # tìm file theo mẫu tên trong thư mục chứa code (tránh lỗi khi tên file có đuôi _1, _2...)
    files = sorted(BASE.glob(pattern))
    if not files:
        raise FileNotFoundError(f"Không thấy file {pattern} trong {BASE}")
    return files[0]


gdp = pd.read_csv(find_csv("vietnam_gdp_growth*.csv")).rename(columns={"Nam": "Năm", "Tang_truong_%": "GDP"})
inf = pd.read_csv(find_csv("vietnam_inflation*.csv")).rename(columns={"Nam": "Năm", "Lam_phat_%": "Lạm phát"})
eco = gdp.merge(inf, on="Năm", how="inner")      # chỉ giữ giai đoạn chung 1996–2024
print(f"GDP: {gdp['Năm'].min()}–{gdp['Năm'].max()} | Lạm phát: {inf['Năm'].min()}–{inf['Năm'].max()} | chung: {len(eco)} năm")
display(eco[["GDP", "Lạm phát"]].describe().round(2))

# %%
fig, axes = plt.subplots(2, 1, figsize=(11, 8), sharex=True)
sns.lineplot(data=gdp, x="Năm", y="GDP", marker="o", color="#1f77b4", ax=axes[0])
axes[0].set_ylabel("Tăng trưởng GDP (%)"); axes[0].set_title("Tăng trưởng GDP của Việt Nam, 1985–2024")
for yr, txt in [(2009, "Khủng hoảng\ntoàn cầu"), (2020, "COVID-19")]:
    axes[0].axvline(yr, color="grey", ls=":"); axes[0].text(yr + 0.2, 9, txt, fontsize=8, color="grey")
sns.barplot(data=inf, x="Năm", y="Lạm phát", color="#e67e22", ax=axes[1])
axes[1].set_ylabel("Lạm phát (%)"); axes[1].set_title("Tỉ lệ lạm phát của Việt Nam, 1996–2024")
axes[1].tick_params(axis="x", rotation=90)
plt.tight_layout(); plt.show()

# %%
# Hai chỉ tiêu trên cùng một biểu đồ (hai trục tung)
fig, ax1 = plt.subplots(figsize=(11, 4.8))
sns.lineplot(data=eco, x="Năm", y="GDP", marker="o", color="#1f77b4", label="Tăng trưởng GDP (%)", ax=ax1)
ax2 = ax1.twinx()
sns.lineplot(data=eco, x="Năm", y="Lạm phát", marker="s", color="#e67e22", label="Lạm phát (%)", ax=ax2)
ax1.set_ylabel("GDP (%)"); ax2.set_ylabel("Lạm phát (%)"); ax2.grid(False)
h_a, l_a = ax1.get_legend_handles_labels(); h_b, l_b = ax2.get_legend_handles_labels()
ax1.legend(h_a + h_b, l_a + l_b, loc="upper right"); ax2.get_legend().remove()
ax1.set_title("Lạm phát và tăng trưởng GDP, 1996–2024")
plt.tight_layout(); plt.show()

# %%
# Quan hệ giữa hai biến: toàn bộ mẫu và sau khi bỏ hai năm lạm phát đột biến (2008, 2011)
core = eco[~eco["Năm"].isin([2008, 2011])]
fig, axes = plt.subplots(1, 2, figsize=(12, 4.6), sharey=True)
for ax, d, t in [(axes[0], eco, "Toàn bộ 1996–2024"), (axes[1], core, "Bỏ 2008 và 2011")]:
    sns.regplot(data=d, x="Lạm phát", y="GDP", ax=ax, scatter_kws={"s": 50})
    r = d["GDP"].corr(d["Lạm phát"])
    ax.set_title(f"{t} (r = {r:.2f})")
for _, row in eco[eco["Năm"].isin([2008, 2011, 2020, 2021, 2022])].iterrows():
    axes[0].annotate(int(row["Năm"]), (row["Lạm phát"], row["GDP"]), textcoords="offset points", xytext=(5, 4), fontsize=8)
plt.tight_layout(); plt.show()

pearson = eco["GDP"].corr(eco["Lạm phát"])
spearman = eco["GDP"].corr(eco["Lạm phát"], method="spearman")
lag_inf = eco["GDP"].corr(eco["Lạm phát"].shift(1))     # lạm phát năm trước → GDP năm nay
lag_gdp = eco["Lạm phát"].corr(eco["GDP"].shift(1))     # GDP năm trước → lạm phát năm nay
print(f"Pearson = {pearson:.3f} | Spearman = {spearman:.3f}")
print(f"Lạm phát(t-1) ↔ GDP(t) = {lag_inf:.3f} | GDP(t-1) ↔ Lạm phát(t) = {lag_gdp:.3f}")
print(f"Pearson khi bỏ 2008, 2011 = {core['GDP'].corr(core['Lạm phát']):.3f}")

# %%
# So sánh theo giai đoạn
eco["Giai đoạn"] = pd.cut(eco["Năm"], [1995, 2007, 2012, 2019, 2024],
                          labels=["1996–2007", "2008–2012", "2013–2019", "2020–2024"])
stage = eco.groupby("Giai đoạn", observed=True)[["GDP", "Lạm phát"]].agg(["mean", "std"]).round(2)
display(stage)

long = eco.melt(id_vars=["Năm", "Giai đoạn"], value_vars=["GDP", "Lạm phát"], var_name="Chỉ tiêu", value_name="%")
fig, axes = plt.subplots(1, 2, figsize=(12, 4.4))
sns.barplot(data=long, x="Giai đoạn", y="%", hue="Chỉ tiêu", errorbar="sd", palette=["#1f77b4", "#e67e22"], ax=axes[0])
axes[0].set_title("Trung bình theo giai đoạn (thanh sai số = độ lệch chuẩn)")
sns.boxplot(data=long, x="Giai đoạn", y="%", hue="Chỉ tiêu", palette=["#1f77b4", "#e67e22"], ax=axes[1])
axes[1].set_title("Phân bố theo giai đoạn")
plt.tight_layout(); plt.show()


# ======================================================================# %%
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
from sklearn.linear_model import LinearRegression
from sklearn.model_selection import LeaveOneOut, cross_val_predict
from sklearn.metrics import r2_score, mean_squared_error

health = pd.read_csv(BASE / "health.csv")
print(health.shape, "| thiếu dữ liệu:", int(health.isna().sum().sum()))
display(health.describe().round(2))

# %%
corr = health.corr()
display(corr.round(3))

fig, axes = plt.subplots(1, 2, figsize=(12, 4.6), gridspec_kw={"width_ratios": [1, 1.4]})
sns.heatmap(corr, annot=True, fmt=".2f", cmap="coolwarm", vmin=-1, vmax=1, square=True, ax=axes[0])
axes[0].set_title("Ma trận tương quan Pearson")
sns.scatterplot(data=health, x="age", y="bmi", hue="chol", palette="viridis", s=90, ax=axes[1])
axes[1].set_title("Tuổi – BMI (màu = cholesterol)")
plt.tight_layout(); plt.show()

# %%
FEATURES = {
    "Mô hình 1: chol ~ tuổi":        ["age"],
    "Mô hình 2: chol ~ BMI":         ["bmi"],
    "Mô hình 3: chol ~ tuổi + BMI":  ["age", "bmi"],
}
y = health["chol"]
models, rows = {}, []
for name, cols in FEATURES.items():
    X = health[cols]
    m = LinearRegression().fit(X, y)
    pred = m.predict(X)
    loo = cross_val_predict(LinearRegression(), X, y, cv=LeaveOneOut())   # n nhỏ → kiểm tra chéo bỏ-một
    r2 = r2_score(y, pred)
    adj = 1 - (1 - r2) * (len(y) - 1) / (len(y) - len(cols) - 1)
    models[name] = m
    rows.append({"Mô hình": name, "Hệ số chặn": m.intercept_,
                 "Hệ số": ", ".join(f"{c}={k:.4f}" for c, k in zip(cols, m.coef_)),
                 "R²": r2, "R² hiệu chỉnh": adj, "RMSE": mean_squared_error(y, pred) ** 0.5,
                 "R² (LOO-CV)": r2_score(y, loo)})
results = pd.DataFrame(rows).set_index("Mô hình")
display(results.round(4))

# %%
fig, axes = plt.subplots(1, 2, figsize=(12, 4.4))
for ax, col, color in zip(axes, ["age", "bmi"], ["#1f77b4", "#d62728"]):
    sns.regplot(data=health, x=col, y="chol", ci=95, color=color, ax=ax)
    m = models[f"Mô hình {1 if col == 'age' else 2}: chol ~ " + ("tuổi" if col == "age" else "BMI")]
    ax.set_title(f"chol = {m.intercept_:.3f} + {m.coef_[0]:.4f}·{col}")
plt.tight_layout(); plt.show()

# Mô hình 2 biến: mặt phẳng hồi quy trong không gian 3D
m3 = models["Mô hình 3: chol ~ tuổi + BMI"]
ga, gb = np.meshgrid(np.linspace(health.age.min(), health.age.max(), 20),
                     np.linspace(health.bmi.min(), health.bmi.max(), 20))
gz = m3.intercept_ + m3.coef_[0] * ga + m3.coef_[1] * gb
fig = plt.figure(figsize=(7, 5.5))
ax = fig.add_subplot(projection="3d")
ax.plot_surface(ga, gb, gz, alpha=0.35, cmap="viridis")
ax.scatter(health.age, health.bmi, health.chol, color="crimson", s=40)
ax.set_xlabel("Tuổi"); ax.set_ylabel("BMI"); ax.set_zlabel("Cholesterol")
ax.set_title("Mặt phẳng hồi quy: chol ~ tuổi + BMI")
plt.show()

# %%
def bmi_category(bmi):
    if bmi < 18.5: return "Thiếu cân (Underweight)", "Thấp"
    if bmi < 25:   return "Bình thường (Normal)", "Trung bình"
    if bmi < 30:   return "Thừa cân (Overweight)", "Tăng nhẹ"
    if bmi < 35:   return "Béo phì độ I", "Trung bình–vừa"
    if bmi < 40:   return "Béo phì độ II", "Nặng"
    return "Béo phì độ III", "Rất nặng"


def calc_bmi(height_cm, weight_kg):
    return weight_kg / (height_cm / 100) ** 2


# --- Widget 1: tính BMI ---
h1 = widgets.FloatText(value=170, description="Cao (cm)")
w1 = widgets.FloatText(value=65, description="Nặng (kg)")
o1 = widgets.HTML()


def on_bmi(*_):
    if h1.value <= 0 or w1.value <= 0:
        o1.value = "<span style='color:#c0392b'>Chiều cao và cân nặng phải > 0</span>"; return
    b = calc_bmi(h1.value, w1.value)
    cat, risk = bmi_category(b)
    o1.value = f"<b>BMI = {b:.1f} kg/m²</b> – {cat}; nguy cơ sức khoẻ: {risk}"


for w in (h1, w1): w.observe(on_bmi, names="value")
on_bmi()
display(widgets.VBox([widgets.HTML("<h4>Widget tính chỉ số BMI</h4>"), widgets.HBox([h1, w1]), o1]))

# %%
# --- Widget 2: dự đoán cholesterol (chiều cao, cân nặng → BMI; cùng tuổi → mô hình 3) ---
model_pred = models["Mô hình 3: chol ~ tuổi + BMI"]
AGE_RNG = (health.age.min(), health.age.max())
BMI_RNG = (health.bmi.min(), health.bmi.max())

h2 = widgets.FloatText(value=170, description="Cao (cm)")
w2 = widgets.FloatText(value=65, description="Nặng (kg)")
a2 = widgets.IntSlider(value=35, min=10, max=90, description="Tuổi")
o2 = widgets.HTML()


def on_pred(*_):
    if h2.value <= 0 or w2.value <= 0:
        o2.value = "<span style='color:#c0392b'>Chiều cao và cân nặng phải > 0</span>"; return
    b = calc_bmi(h2.value, w2.value)
    chol = float(model_pred.predict(pd.DataFrame({"age": [a2.value], "bmi": [b]}))[0])
    msg = f"BMI = <b>{b:.1f}</b> ({bmi_category(b)[0]})<br>Cholesterol dự đoán: <b style='font-size:1.2em'>{chol:.2f}</b>"
    if not (AGE_RNG[0] <= a2.value <= AGE_RNG[1] and BMI_RNG[0] <= b <= BMI_RNG[1]):
        msg += (f"<br><span style='color:#c0392b'>Cảnh báo: đầu vào nằm ngoài khoảng dữ liệu huấn luyện "
                f"(tuổi {AGE_RNG[0]}–{AGE_RNG[1]}, BMI {BMI_RNG[0]}–{BMI_RNG[1]}), dự đoán kém tin cậy.</span>")
    o2.value = msg


for w in (h2, w2, a2): w.observe(on_pred, names="value")
on_pred()
display(widgets.VBox([widgets.HTML("<h4>Widget dự đoán cholesterol</h4>"),
                      widgets.HBox([h2, w2]), a2, o2]))
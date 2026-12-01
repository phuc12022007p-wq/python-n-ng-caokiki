

# ======================================================================import pandas as pd
import matplotlib.pyplot as plt
import ipywidgets as widgets
from IPython.display import display, clear_output

# 1. Đọc dữ liệu
df = pd.read_csv('abc-27.csv', header=None)
cols = [f"Giá_{i+1}" for i in range(df.shape[1])]
df.columns = cols
df.insert(0, 'Ngày', pd.date_range("2024-01-01", periods=len(df), freq="D"))

date_options = list(df['Ngày'])

# 2. MODULE 1: Bộ lọc & nút điều khiển
dd_metric = widgets.Dropdown(options=cols, value=cols[0], description='Chỉ số:')
sl_ma = widgets.IntSlider(value=10, min=2, max=50, description='MA (ngày):')
sl_range = widgets.SelectionRangeSlider(
    options=date_options,
    index=(0, len(date_options) - 1),
    description='Thời gian:',
    layout=widgets.Layout(width='700px'))
dd_rows = widgets.Dropdown(options=[10, 20, 50, 100], value=10, description='Số dòng:')
btn_apply = widgets.Button(description='Áp dụng', button_style='primary')
btn_reset = widgets.Button(description='Reset', button_style='warning')

module1 = widgets.VBox([
    widgets.HBox([dd_metric, sl_ma, dd_rows]),
    sl_range,
    widgets.HBox([btn_apply, btn_reset])
])

# 3. MODULE 2 & 3: vùng hiển thị
out_table = widgets.Output()
out_chart = widgets.Output()

def update(_=None):
    start, end = sl_range.value
    d = df[(df['Ngày'] >= start) & (df['Ngày'] <= end)].copy()
    metric, ma = dd_metric.value, sl_ma.value
    d['MA'] = d[metric].rolling(ma).mean()

    with out_table:
        clear_output(wait=True)
        display(d[['Ngày', metric, 'MA']].head(dd_rows.value).round(2))
        display(d[metric].describe().round(2).to_frame().T)  # thống kê nhanh

    with out_chart:
        clear_output(wait=True)
        fig, ax = plt.subplots(figsize=(10, 4))
        ax.plot(d['Ngày'], d[metric], label=metric)
        ax.plot(d['Ngày'], d['MA'], '--', label=f'MA {ma} ngày')
        ax.set_title(f'Biến động {metric} và đường MA')
        ax.set_xlabel('Ngày'); ax.set_ylabel('Giá')
        ax.grid(True, linestyle=':', alpha=0.6); ax.legend()
        plt.show()

def reset(_):
    dd_metric.value = cols[0]
    sl_ma.value = 10
    dd_rows.value = 10
    sl_range.index = (0, len(date_options) - 1)
    update()

btn_apply.on_click(update)
btn_reset.on_click(reset)

# 4. Ghép dashboard
tabs = widgets.Accordion(children=[module1, out_table, out_chart])
for i, t in enumerate(['Module 1: Bộ lọc & điều khiển',
                       'Module 2: Bảng số liệu',
                       'Module 3: Biểu đồ']):
    tabs.set_title(i, t)
tabs.selected_index = None
tabs.selected_index = 0

display(tabs)
update()
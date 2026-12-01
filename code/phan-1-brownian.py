import numpy as np
import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
from matplotlib import animation
from matplotlib.lines import Line2D

SEED = 27
L = 5.0            
N_STEPS = 600      
SIGMA = 0.25       
TRAIL = 120       
FPS = 30
OUT = "brownian_simulation.mp4"
CMAPS = ["Blues", "Reds", "Greens"]       
COLORS = ["darkblue", "darkred", "darkgreen"]
N_PARTICLES = len(CMAPS)

def reflect(pos, vel_step, L):
    """Cộng bước đi và phản xạ tại biên để hạt luôn nằm trong hộp."""
    new = pos + vel_step
    period = 4 * L
    shifted = np.mod(new + L, period)
    folded = np.where(shifted > 2 * L, period - shifted, shifted)
    return folded - L


def simulate(n_particles=N_PARTICLES, n_steps=N_STEPS, sigma=SIGMA, L=L, seed=SEED):
    rng = np.random.default_rng(seed)
    path = np.zeros((n_steps, n_particles, 3))   
    for t in range(1, n_steps):
        step = rng.normal(0.0, sigma, size=(n_particles, 3))
        path[t] = reflect(path[t - 1], step, L)
    return path


path = simulate()
assert np.all(np.abs(path) <= L + 1e-12), "Có hạt ra khỏi hộp!"

fig = plt.figure(figsize=(9, 5.6), dpi=130)
gs = fig.add_gridspec(3, 2, width_ratios=[2.6, 1], hspace=0.55, wspace=0.12,
                      left=0.02, right=0.97, top=0.93, bottom=0.12)
ax3d = fig.add_subplot(gs[:, 0], projection="3d")
ax3d.set_xlim(-L, L); ax3d.set_ylim(-L, L); ax3d.set_zlim(-L, L)
ax3d.set_xlabel("x"); ax3d.set_ylabel("y"); ax3d.set_zlabel("z")
ax3d.set_xticks([]); ax3d.set_yticks([]); ax3d.set_zticks([])
ax3d.set_box_aspect((1, 1, 1))

proj_defs = [("xy", 0, 1), ("yz", 1, 2), ("xz", 0, 2)]
proj_axes = []
for k, (name, i, j) in enumerate(proj_defs):
    a = fig.add_subplot(gs[k, 1])
    a.set_xlim(-L, L); a.set_ylim(-L, L)
    a.set_aspect("equal")
    a.set_title(name, fontsize=10, pad=2)
    a.grid(True, linestyle=":", alpha=0.7)
    a.tick_params(labelsize=8)
    proj_axes.append(a)

handles = [Line2D([], [], marker="o", ls="", color=c, markersize=7) for c in COLORS]
legend = fig.legend(handles, [""] * N_PARTICLES, loc="lower left", ncol=N_PARTICLES,
                    bbox_to_anchor=(0.0, 0.0), frameon=False, fontsize=9,
                    columnspacing=1.2, handletextpad=0.3)
time_text = fig.text(0.5, 0.965, "", ha="center", fontsize=11)

scat3d = [None] * N_PARTICLES
scat2d = [[None] * N_PARTICLES for _ in proj_defs]


def update(frame):
    lo = max(0, frame - TRAIL + 1)
    seg = path[lo:frame + 1]
    n = len(seg)
    shade = np.linspace(0.25, 1.0, n)

    for p in range(N_PARTICLES):
        cmap = plt.get_cmap(CMAPS[p])
        cols = cmap(shade)
        x, y, z = seg[:, p, 0], seg[:, p, 1], seg[:, p, 2]

        if scat3d[p] is not None:
            scat3d[p].remove()
        scat3d[p] = ax3d.scatter(x, y, z, c=cols, s=14, depthshade=False)

        for k, (name, i, j) in enumerate(proj_defs):
            if scat2d[k][p] is not None:
                scat2d[k][p].remove()
            scat2d[k][p] = proj_axes[k].scatter(seg[:, p, i], seg[:, p, j],
                                                c=cols, s=5)

        cur = path[frame, p]
        legend.get_texts()[p].set_text(f"({cur[0]:.2f},{cur[1]:.2f},{cur[2]:.2f})")

    time_text.set_text(f"Bước t = {frame}")
    ax3d.view_init(elev=22, azim=-60 + 0.15 * frame)
    return []


if __name__ == "__main__":
    ani = animation.FuncAnimation(fig, update, frames=N_STEPS, blit=False)
    writer = animation.FFMpegWriter(fps=FPS, bitrate=3000)
    ani.save(OUT, writer=writer)
    print(f"Đã lưu video: {OUT}")
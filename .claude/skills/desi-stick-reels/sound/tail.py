_rt = T(int(1.2 * SR)); IRl = G.standard_normal(len(_rt)) * np.exp(-_rt * 5); IRr = G.standard_normal(len(_rt)) * np.exp(-_rt * 5)
IRl = lp(IRl, 5500); IRr = lp(IRr, 5500); IRl /= np.sqrt(np.sum(IRl ** 2)); IRr /= np.sqrt(np.sum(IRr ** 2))
mono = mus.mean(1); mus[:, 0] += fftconvolve(mono, IRl)[:N] * .25; mus[:, 1] += fftconvolve(mono, IRr)[:N] * .25
mus[:, 0] = hp(mus[:, 0], 70); mus[:, 1] = hp(mus[:, 1], 70)
mus = mus / (np.sqrt(np.mean(mus ** 2)) + 1e-9) * 10 ** (-22 / 20)
sfx = sfx / (np.max(np.abs(sfx)) + 1e-9) * 10 ** (-6 / 20)
for name, buf in (('music', mus), ('sfx', sfx), ('amb', amb)):
    buf = np.clip(buf, -.99, .99); sf.write(f'audio/{name}.wav', buf.astype(np.float32), SR, subtype='FLOAT')
print('stems written', f'{DUR:.2f} s')

# Gera data/quiz-resultados.json: tentativas fictícias do quiz de Matemática das turmas de 1ª série do professor de
# demonstração (tt1 e tt5), para o painel "acertos da turma por habilidade". Semente fixa: o arquivo sai sempre igual.
import json, sys, random
raiz = sys.argv[1]
prof = json.load(open(f'{raiz}/data/professor.json', encoding='utf-8'))
quiz = json.load(open(f'{raiz}/data/quiz.json', encoding='utf-8'))
bancos = {b['id']: b for b in quiz['bancos']}
rnd = random.Random(2026)
# dificuldade de cada pergunta (somada à chance de acerto): irracionais e concavidade costumam pesar mais
AJUSTE = {'mat-1em-b2': [0.0, -0.18, -0.12, 0.05, -0.08], 'mat-1em-b3': [0.08, 0.04, -0.15, -0.10, -0.05]}
DIAS = ['2026-09-28', '2026-09-29', '2026-09-30', '2026-10-01', '2026-10-02', '2026-10-05', '2026-10-06']
tentativas = []
for turma in ('tt1', 'tt5'):
    for a in prof['diario'][turma]:
        if a['id'] == 'a3':  # a estudante de demonstração faz o quiz de verdade no navegador
            continue
        nota = a['n2'] if a['n2'] is not None else a['n1']
        if nota is None:
            continue
        for banco, chance in (('mat-1em-b2', 0.85 if nota < 6 else 0.5), ('mat-1em-b3', 0.45)):
            if rnd.random() > chance:
                continue
            acertos = [rnd.random() < max(0.05, min(0.97, 0.12 + 0.08 * nota + aj)) for aj in AJUSTE[banco]]
            tentativas.append({'turmaId': turma, 'estudanteId': a['id'], 'banco': banco, 'quando': rnd.choice(DIAS), 'acertos': acertos})
saida = {
    'sobre': 'Tentativas fictícias do quiz de Matemática da 1ª série A e B (dados de demonstração, gerados por tools/gerar-quiz-resultados.py com semente fixa). Cada item guarda o acerto de cada pergunta, na ordem do quiz. As tentativas feitas no navegador pelos estudantes de demonstração somam-se a estas.',
    'tentativas': tentativas,
}
txt = '{\n  "sobre": ' + json.dumps(saida['sobre'], ensure_ascii=False) + ',\n  "tentativas": [\n' + ',\n'.join('    ' + json.dumps(t, ensure_ascii=False) for t in tentativas) + '\n  ]\n}\n'
assert json.loads(txt) == saida
open(f'{raiz}/data/quiz-resultados.json', 'w', encoding='utf-8').write(txt)
print(len(tentativas), sum(1 for t in tentativas if t['turmaId'] == 'tt1'))

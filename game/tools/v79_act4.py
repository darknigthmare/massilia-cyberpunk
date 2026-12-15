"""Acte IV « Le bail du réel »: one authored operation inside the existing Act III owner.

The operation is appended to V45_OPERATIONS in soma-v45-city, so progression,
physical proofs, the single payment at the Station Zéro console and persistence
(soma-massilia.city.v45) stay those of the parent. Six unique anchors add the
multi-approach interruption, the reputation-gated final choice, the outcome and the tracker label.
"""
from build_v68 import replace_once, rewrite_script

MODULES = ('act4-runtime',)
MARKER = '/* SOMA v79 act4: Acte IV'

ANCHORS = (
    ("if(step.kind==='combat')return v45OwnerEnemies(`operation-${op.id}-${record.step}`).length===0;",
     "if(step.kind==='combat')return v45OwnerEnemies(`operation-${op.id}-${record.step}`).length===0||v79Act4ApproachAuthorized45(op,record,step,proof);",
     'interruption step also accepts a verified stealth or hack proof'),
    ("if(step.kind==='choice')return (step.choices||[]).some(([id])=>id===choice);",
     "if(step.kind==='choice')return (step.choices||[]).some(([id])=>id===choice)&&v79Act4ChoiceAllowed45(step,choice);",
     'final choice re-checks reputation when it is committed'),
    ("if(step.kind==='combat'){const enemies=v45OwnerEnemies(`operation-${op.id}-${s.step}`);",
     "if(step.kind==='combat'&&step.approaches)return v79Act4ApproachDialogue45(op,s,step,o,proof);\n  if(step.kind==='combat'){const enemies=v45OwnerEnemies(`operation-${op.id}-${s.step}`);",
     'interruption dialogue offers combat, stealth and hack'),
    ("if(step.kind==='choice'){showDialogue(op.title,[step.label,...op.intro.slice(-1)]",
     "if(step.kind==='choice'&&op.id===V79_ACT4.ID)return v79Act4ChoiceDialogue45(op,s,step,o,proof);\n  if(step.kind==='choice'){showDialogue(op.title,[step.label,...op.intro.slice(-1)]",
     'confrontation dialogue lists open and closed endings'),
    ("s.status='done';s.paid=true;V45.stats.operationsClosed++;",
     "s.status='done';s.paid=true;V45.stats.operationsClosed++;v79Act4Close45(op,s);",
     'ending reputation applied once with the single payment'),
    ("`<small>ACTE III · 0.45</small><b>${tracked.title}</b>",
     "`<small>${V45.tracked?.kind==='operation'&&V45.tracked.id===V79_ACT4.ID?'ACTE IV · 0.79':'ACTE III · 0.45'}</small><b>${tracked.title}</b>",
     'tracker names the act of the followed operation'),
)
INSERT_BEFORE = 'const V45_OPERATION_BY_ID=Object.fromEntries(V45_OPERATIONS.map(x=>[x.id,x]));'


def patch_city(body, runtime):
    for old, new, label in ANCHORS:
        body = replace_once(body, old, new, 'v79 act4: ' + label)
    return replace_once(body, INSERT_BEFORE, runtime + '\n' + INSERT_BEFORE, 'v79 act4: operation appended before the id index')


def patch_html(html, scripts):
    if MARKER in html:
        raise ValueError('Acte IV v79 déjà appliqué.')
    if html.count('id="soma-v45-city"') != 1 or html.count('id="soma-v78-edition"') != 1:
        raise ValueError('Propriétaire v45 ou parent v78 absent pour l’Acte IV.')
    runtime = scripts.get(MODULES[0])
    if not isinstance(runtime, str) or MARKER not in runtime or '</script' in runtime.lower():
        raise ValueError('Module Acte IV v79 invalide.')
    return rewrite_script(html, 'soma-v45-city', lambda body: patch_city(body, runtime))


def patch_viewer(html, scripts):
    return html

# GamiFynancial pilot analysis (3B Appendix D rules). Usage: python3 -I pilot_analysis.py <private export dir> <output dir>
# Inputs are private (Replit .local/trial-private export + Forms CSV); never commit data or outputs.
import sys, json, math
import pandas as pd, numpy as np
from scipy import stats
R=sys.argv[1]; O=sys.argv[2]
s=pd.read_csv(f'{R}/trial_sessions.csv')
e=pd.read_csv(f'{R}/trial_events.csv')
pre=pd.read_csv([f for f in __import__('glob').glob(f'{R}/*Pre-play*.csv')][0])
pre.columns=[c.split(' ')[0] for c in pre.columns]
pre['ts']=pd.to_datetime(pre['Timestamp'].str.replace(' EST',''),format='%Y/%m/%d %I:%M:%S %p')
pre=pre.sort_values('ts').groupby('P1').tail(1).set_index('P1')
pre.index=pre.index.str.replace('P027','P028')
s['prior']=s.participant_id.map(pre['P5'])
s['q5']=s.explanation_score.fillna(0).astype(int)  # conservative: missing = not correct
s['completed']=(s.terminal_status=='completed').astype(int)
s['rating45']=(s.game_like_rating>=4).astype(int)
s['again']=(s.play_again=='Yes').astype(int)
s['dev_help']=s.outside_help.eq('Yes, help with choices or answers')
s['dev_device']=~s.device_type.isin(['Laptop','Desktop']) & s.device_type.notna()
s['fast']=s.participant_id.isin(['P001','P028'])
def wilson(x,n,z=1.959964):
    if n==0: return (np.nan,np.nan)
    p=x/n; d=1+z*z/n; c=p+z*z/(2*n); h=z*math.sqrt(p*(1-p)/n+z*z/(4*n*n)); return ((c-h)/d,(c+h)/d)
def newcombe(x1,n1,x2,n2):  # B minus A: x1,n1 = B
    p1,p2=x1/n1,x2/n2; l1,u1=wilson(x1,n1); l2,u2=wilson(x2,n2); d=p1-p2
    return d, d-math.sqrt((p1-l1)**2+(u2-p2)**2), d+math.sqrt((u1-p1)**2+(p2-l2)**2)
def compare(df,col,label):
    a=df[df.condition=='A'][col]; b=df[df.condition=='B'][col]
    xa,na,xb,nb=int(a.sum()),len(a),int(b.sum()),len(b)
    d,lo,hi=newcombe(xb,nb,xa,na)
    p=stats.fisher_exact([[xb,nb-xb],[xa,na-xa]]).pvalue
    return dict(analysis=label,A=f'{xa}/{na} ({xa/na:.0%})',B=f'{xb}/{nb} ({xb/nb:.0%})',diff_pp=round(100*d,1),ci95=f'{100*lo:.1f} to {100*hi:.1f}',fisher_p=round(p,3))
rows=[]
rows.append(compare(s,'q5','Primary (3B rule): all 25 starters, missing = not correct'))
rows.append(compare(s[s.explanation_score.notna()],'q5','Complete case (answered Q5)'))
rows.append(compare(s[~s.dev_help & ~s.dev_device],'q5','Sensitivity: excl. help with answers and non-laptop devices'))
rows.append(compare(s[~s.fast],'q5','Post hoc: excl. two very fast plays (P001, P028)'))
prim=pd.DataFrame(rows); prim.to_csv(f'{O}/primary.csv',index=False)
print(prim.to_string(index=False))
# 3A gates per arm (conservative denominators = starters)
g=[]
for c,d in s.groupby('condition'):
    n=len(d)
    def f(x,t): return f'{x}/{n} ({x/n:.0%}) {"PASS" if x/n>=t else "MISS"}'
    g.append(dict(version=c,starters=n,completion_80=f(d.completed.sum(),.8),correct_explanation_80=f(d.q5.sum(),.8),rating_4_5_70=f(d.rating45.sum(),.7),play_again_60=f(d.again.sum(),.6)))
gates=pd.DataFrame(g); gates.to_csv(f'{O}/gates.csv',index=False); print(); print(gates.to_string(index=False))
# Secondary
sec=[]
for c,d in s.groupby('condition'):
    sec.append(dict(version=c,
      q6_tradeoff=f"{int(d.tradeoff_score.fillna(0).sum())}/{len(d)}",
      q7_bill=f"{int(d.bill_source_score.fillna(0).sum())}/{len(d)}",
      q8_refill=f"{int(d.refill_score.fillna(0).sum())}/{len(d)}",
      items_correct_median=d.learning_items_correct[d.learning_items_answered>0].median(),
      rating_median=d.game_like_rating.median(),
      minutes_median=round(d.duration_seconds.median()/60,1),
      minutes_range=f"{d.duration_seconds.min()/60:.1f}-{d.duration_seconds.max()/60:.1f}",
      decisions_viewed_median=d.decisions_viewed.median(),
      emergency_reached=f"{int(d.emergency_reached.sum())}/{len(d)}",
      tab_switch_sessions=int(e[(e.condition==c)&(e.event_type=='visibility_change')].session_id.nunique()),
      non_laptop=int(d.dev_device.sum()), help_answers=int(d.dev_help.sum())))
sec=pd.DataFrame(sec); sec.to_csv(f'{O}/secondary.csv',index=False); print(); print(sec.T.to_string())
ra=s[(s.condition=='A')].game_like_rating.dropna(); rb=s[(s.condition=='B')].game_like_rating.dropna()
mw=stats.permutation_test((rb.values,ra.values),lambda x,y: stats.mannwhitneyu(x,y).statistic,permutation_type='independent',n_resamples=20000,random_state=1)
print('\nRating Mann-Whitney permutation p =',round(mw.pvalue,3),'(nA',len(ra),'nB',len(rb),')')
print('\nPrior learning by version:'); print(pd.crosstab(s.prior.fillna('(missing)'),s.condition).to_string())
# Paths: choices per decision
ch=e[e.event_type=='choice_selected'].copy()
ch['decision']=ch.groupby('session_id').cumcount()+1
paths=ch.groupby(['condition','decision','choice_id']).size().rename('n').reset_index()
shown=e[e.event_type=='decision_view'].groupby(['condition','turn_id']).session_id.nunique()
paths.to_csv(f'{O}/choices.csv',index=False); print(); print(paths.to_string(index=False))
json.dump(dict(mw_p=mw.pvalue),open(f'{O}/misc.json','w'))
s.to_csv(f'{O}/analysis_table_private.csv',index=False)

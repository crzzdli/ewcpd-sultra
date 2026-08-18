window.EWCPD_EWS = {
  score(row){return row},
  level(score){return score>=60?"HIGH":score>=30?"WATCH":"LOW"},
  growth(cur,prev){return prev>0?(cur-prev)/prev:(cur>0?1:0)}
};
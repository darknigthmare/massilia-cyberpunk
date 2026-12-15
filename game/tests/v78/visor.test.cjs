'use strict';
const {test} = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const {readFileSync} = require('node:fs');
const {join} = require('node:path');
const source = readFileSync(join(__dirname, '../../src/v78/visor-runtime.js'), 'utf8');

function mount() {
  const buttons = [], keys = [], styles = [];
  const slot = {appendChild: button => buttons.push(button)};
  const layout = {dataset:{}, querySelector: selector => {
    assert.equal(selector, '[data-v72-hud-slot="status"]');
    return slot;
  }};
  const context = {
    paused:false, blocked:false, hidden:false,
    document:{
      getElementById:id=>id==='v72-hud-layout' ? layout : null,
      createElement:tag=>tag==='style' ? {} : {
        lastElementChild:{}, setAttribute(k,v){this[k]=v;},
        addEventListener(type,fn){this[type]=fn;},
        getClientRects:()=>context.hidden ? [] : [{}],
      },
      head:{appendChild:style=>styles.push(style)},
      querySelector:()=>context.blocked,
    },
    window:{addEventListener:(type,fn)=>{assert.equal(type,'keydown');keys.push(fn);}},
  };
  vm.runInNewContext(source, context);
  vm.runInNewContext(source, context);
  assert.equal(styles.length,1);
  assert.equal(buttons.length,1);
  assert.equal(keys.length,1);
  return {context, layout, button:buttons[0], press:opts=>{
    let consumed = false;
    keys[0]({key:'End', preventDefault(){consumed=true;}, ...opts});
    return consumed;
  }};
}

test('HUD density is local to the mounted layout and has one keyboard and pointer control', () => {
  const {layout,button,press} = mount();
  assert.equal(button['aria-keyshortcuts'],'End');
  assert.equal(layout.dataset.visor78,'compact');
  assert.equal(press(),true);
  assert.equal(layout.dataset.visor78,'full');
  button.click();
  assert.equal(layout.dataset.visor78,'compact');
});

test('the density shortcut leaves menus, driving, focus, modifiers and existing controls alone', () => {
  const {layout,context,press} = mount();
  for (const event of [{key:'Escape'},{key:'i'},{key:'F6'},{ctrlKey:true},{shiftKey:true},
    {altKey:true},{metaKey:true},{repeat:true},{defaultPrevented:true},
    {target:{isContentEditable:true}},{target:{closest:()=>true}}])
    assert.equal(press(event),false);
  for (const flag of ['paused','blocked','hidden']) {
    context[flag]=true;
    assert.equal(press(),false);
    context[flag]=false;
  }
  assert.equal(layout.dataset.visor78,'compact');
});

'use strict';
chrome.action.onClicked.addListener(async () => {
  const url = chrome.runtime.getURL('index.html');
  const views = await chrome.runtime.getContexts({contextTypes:['TAB'],documentUrls:[url]});
  const view = views.find(v => v.tabId > 0 && v.frameId === 0);
  if (view) {
    try {
      await chrome.tabs.update(view.tabId, {active:true});
      await chrome.windows.update(view.windowId, {focused:true});
      await chrome.runtime.sendMessage({operation:'update-dashboard'});
      return;
    } catch {}
  }
  await chrome.tabs.create({url});
});

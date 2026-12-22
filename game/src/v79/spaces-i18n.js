/* SOMA v79 — anglais des lieux ajoutés : les modules spaces/deep/mega/home… rangent leur traduction à côté du texte
 * français (tr, tf) ; ce module la confie au dictionnaire. Il doit suivre i18n-runtime et tous ces modules. */
(function(root){
  'use strict';
  const X=root.__SOMA_SPACES79__,I=root.__SOMA_I18N79__;
  if(X&&I)I.register('en',X.EN,X.rules());
})(typeof window!=='undefined'?window:globalThis);

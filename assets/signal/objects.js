// Each plate is a different extruded silhouette. Depth is in CSS pixels.
// Only the parent and the two independent rings move, with no JS render loop.
(() => {
  const mount = document.querySelector('.vx-object');
  if (!mount) return;
  const models = {
    vpn:['M100 13L174 41V94Q170 148 100 187Q30 148 26 94V41Z','M61 97L89 125L143 68L154 80L89 148L49 109Z'],
    pricing:['M16 56Q16 36 37 36H163Q184 36 184 56V144Q184 164 163 164H37Q16 164 16 144Z','M19 62H181V82H19ZM39 113H86V132H39ZM123 112H158V130H123Z'],
    contact:['M19 105A81 81 0 0 1 181 105V138Q181 173 145 173H98V161H144Q162 161 164 146H137V89H160A61 61 0 0 0 40 89H63V146H33Q19 146 19 132Z','M28 99H51V136H28ZM149 99H172V136H149ZM94 156H123V178H94Z'],
    software:['M22 54L100 12L178 54V145L100 188L22 145Z','M34 58L100 94L166 58V73L107 105V173L93 165V105L34 73ZM64 36L132 72L147 64L79 28Z'],
    'free-tools':['M26 27H91V92H26ZM109 27H174V92H109ZM26 109H91V174H26ZM109 109H174V174H109Z','M115 36H166V84H115ZM38 133H79V148H38Z'],
    'password-generator':['M41 80H51V61A49 49 0 0 1 149 61V80H159Q174 80 174 95V161Q174 177 159 177H41Q26 177 26 161V95Q26 80 41 80ZM72 80H128V61A28 28 0 0 0 72 61Z','M92 129A16 16 0 1 1 108 129L112 153H88Z'],
    'image-to-pdf':['M47 15H123L165 58V181H47ZM27 42H36V162H27Z','M119 24V63H156ZM67 90H144V102H67ZM67 117H144V129H67ZM67 144H118V156H67Z'],
    'image-compressor':['M22 22H178V178H22ZM42 42V158H158V42Z','M52 52H67V75H90V90H52ZM148 148H133V125H110V110H148ZM52 148V110H90V125H67V148ZM148 52V90H110V75H133V52Z'],
    'background-remover':['M18 35H182V165H18ZM34 51V149H166V51Z M42 139L79 87L101 113L122 92L159 139Z','M132 12L142 45L174 55L142 65L132 98L122 65L90 55L122 45Z'],
    'text-case-converter':['M16 161L68 30H98L148 161H119L109 134H54L44 161ZM65 109H100L83 60Z','M116 49H185V68H161V149H141V68H116Z'],
    'url-encoder-decoder':['M79 64L111 32A40 40 0 0 1 168 89L136 121L121 106L153 74A19 19 0 0 0 126 47L94 79ZM121 136L89 168A40 40 0 0 1 32 111L64 79L79 94L47 126A19 19 0 0 0 74 153L106 121Z','M60 126L126 60L140 74L74 140Z'],
    'word-counter':['M20 90H50V171H20ZM64 54H94V171H64ZM108 22H138V171H108ZM152 68H182V171H152Z','M115 32H131V161H115ZM27 100H43V116H27Z'],
    'website-audit':['M144 129L187 172L172 187L129 144A73 73 0 1 1 144 129ZM87 33A54 54 0 1 0 87 141A54 54 0 1 0 87 33Z','M49 87L76 114L122 65L111 54L76 91L60 76Z'],
    'web-development':['M70 35L8 100L70 165L86 148L40 100L86 52ZM130 35L192 100L130 165L114 148L160 100L114 52Z','M110 23H131L90 177H69Z'],
    usage:['M29 157A88 88 0 1 1 171 157L153 142A65 65 0 1 0 47 142ZM50 164H150V180H50Z','M86 113L151 54L113 130A16 16 0 1 1 86 113Z'],
    status:['M100 14A86 86 0 1 0 100 186A86 86 0 1 0 100 14ZM100 31A69 69 0 1 1 100 169A69 69 0 1 1 100 31Z','M29 99H66L85 55L109 119L122 88H171V103H132L108 157L84 93L76 114H29Z'],
    iptv:['M15 31H185V149H15ZM32 48V132H168V48ZM69 161H131V175H69Z','M79 59L136 91L79 122Z'],
    'setup-guide':['M30 22H170V178H30ZM48 40V160H152V40Z','M56 61H75V80H56ZM88 64H140V76H88ZM56 95H75V114H56ZM88 98H140V110H88ZM56 130H75V149H56ZM88 133H140V145H88Z'],
    clothing:['M58 19L100 9L142 19L189 64L160 95L142 81V179H58V81L40 95L11 64Z','M69 24Q100 63 131 24L121 17Q100 40 79 17ZM76 78L100 103L124 78H110L100 89L90 78Z'],
    'free-vpn':['M99 12A88 88 0 1 0 101 188A88 88 0 1 0 99 12ZM100 33A67 67 0 1 1 100 167A67 67 0 1 1 100 33Z','M91 46H109V96L145 117L135 132L91 107Z'],
    ru:['M100 10A90 90 0 1 0 100 190A90 90 0 1 0 100 10ZM100 27A73 73 0 1 1 100 173A73 73 0 1 1 100 27Z','M27 92H173V108H27ZM92 25H108V175H92ZM41 51H159V63H41ZM41 137H159V149H41Z'],
    '404':['M91 20Q100 4 109 20L191 165Q195 177 180 177H20Q5 177 9 165ZM100 48L37 159H163Z','M91 77H109V122H91ZM91 132H109V149H91Z']
  };
  const model = models[document.body.dataset.view];
  if (!model) return;
  const gradients = {
    steel:['#343945','#eaeff9','#777e8b','#181c25','#07080b','#363945','#0c0d12','#741620'],
    edge:['#fcffff','#6d7280','#171b23','#f0f3ff','#373846','#090a0b','#ff4a51','#420608'],
    red:['#fff0df','#ff7771','#ff2534','#a90018','#ff4851']
  };
  const defs=Object.entries(gradients).map(([id,colors]) =>
    '<linearGradient id="vx-'+id+'" x2="45%" y2="100%">'+colors.map((c,i)=>
      '<stop offset="'+i/(colors.length-1)+'" stop-color="'+c+'"/>').join('')+'</linearGradient>').join('');
  const plate=(path,fill,stroke,width,depth,offset=0)=>
    '<svg aria-hidden="true" viewBox="-10 -10 220 220" style="transform:translate3d('+offset+'%,0,'+depth+'px)"><path d="'+path+'" fill-rule="evenodd" fill="'+fill+'" stroke="'+stroke+'" stroke-width="'+width+'" stroke-linejoin="round"/></svg>';
  const [shape,mark]=model;
  mount.innerHTML='<svg width="0" height="0" aria-hidden="true"><defs>'+defs+'</defs></svg><div class="vx-halo"></div><div class="vx-forge">'+
    plate(shape,'url(#vx-edge)','#410611',6,-16,-5)+
    plate(shape,'#130a10','#ff3344',4,-11,-4)+
    plate(shape,'url(#vx-steel)','#101016',5,-7,-2)+
    plate(shape,'url(#vx-steel)','url(#vx-edge)',4,0)+
    plate(mark,'#420009','#130607',5,3)+
    plate(mark,'url(#vx-red)','#ff5451',1,6)+'</div>';
  const motion=matchMedia('(prefers-reduced-motion: reduce)');
  let onScreen=false;
  const sync=()=>mount.classList.toggle('spinning',onScreen&&!document.hidden&&!motion.matches);
  if('IntersectionObserver' in window)new IntersectionObserver(([e])=>{onScreen=e.isIntersecting;sync()}).observe(mount);
  document.addEventListener('visibilitychange',sync);
  motion.addEventListener?.('change',sync);
})();
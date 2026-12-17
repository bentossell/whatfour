const web = initWebsite();
let fromShare = false;
function showWebsite(share) {
  if (!selected || $('card').hidden) return toast('Choose a spot first.');
  fromShare = share;
  web.setLocation(selected, custom || place, $('note').value.trim());
  modal('website');
}
$('embed').onclick = () => showWebsite(true);
$('webClose').onclick = () => (fromShare ? send('linktab') : hide());
$('toWeb').onclick = () => showWebsite(false);

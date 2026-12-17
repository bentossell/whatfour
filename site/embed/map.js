const web = initWebsite();
function editEmbed(editing) {
  $('website').classList.toggle('editing', editing);
  $('editEmbed').setAttribute('aria-expanded', String(editing));
  $('editEmbed').innerHTML = editing ? icon('check') + 'Done' : icon('pencil') + 'Edit';
}
$('editEmbed').onclick = () => editEmbed(!$('website').classList.contains('editing'));
$('webClose').onclick = hide;
$('toWeb').onclick = () => {
  if (!selected || $('card').hidden) return toast('Choose a spot first.');
  editEmbed(false);
  web.setLocation(selected, custom || place, $('note').value.trim());
  modal('website');
};

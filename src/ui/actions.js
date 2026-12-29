// Bottom buttons: WhatsApp (straight to WhatsApp), Instagram and Drone Video (project.json contact.instagram, contact.droneVideo; hidden if empty), Offers (enquiry form with no plot) and DTCP Details (sheet.js).
import { S, $ } from '../state.js';
import { openLeadForm, openWhatsAppGeneral } from './leadForm.js';

export function initActions() {
  const P = S.project;
  if (P.contact?.whatsapp) $('waBtn').addEventListener('click', openWhatsAppGeneral);
  else $('waBtn').hidden = true;
  const ig = P.contact?.instagram;
  if (ig && /^https:\/\//.test(ig)) { $('igBtn').href = ig; $('igBtn').hidden = false; }
  const dv = P.contact?.droneVideo;
  if (dv && /^https:\/\//.test(dv)) { $('drBtn').href = dv; $('drBtn').hidden = false; }
  $('offerLbl').textContent = P.offer?.button || 'Offers';
  $('offerBtn').setAttribute('aria-label', $('offerLbl').textContent);   // phones show only the icon
  $('offerBtn').hidden = !(P.offer?.button || P.offer?.badges?.length);   // no offers: no button
  $('offerBtn').addEventListener('click', () => openLeadForm(null));
}

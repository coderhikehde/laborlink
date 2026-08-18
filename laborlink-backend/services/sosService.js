const SOSIncident = require('../models/SOSIncident');
const Worker = require('../models/Worker');
const Site = require('../models/Site');
const { sendSMS } = require('../utils/smsService');

// ⛔ NEVER ADD UPDATE OR DELETE ROUTES FOR SOSIncidents
// This collection is a permanent legal record

async function generateIncidentId() {
  const count = await SOSIncident.countDocuments();
  const year = new Date().getFullYear();
  const seq = String(count + 1).padStart(6, '0');
  return `SOS-${year}-${seq}`;
}

async function triggerSOS(workerId, triggerMethod, workerGPS, io) {
  console.log(`\n🚨 SOS TRIGGERED — Worker: ${workerId} | Method: ${triggerMethod}`);

  try {
    // Get worker
    const worker = await Worker.findOne({ workerId });
    if (!worker) throw new Error(`Worker ${workerId} not found`);

    // Get site
    const site = await Site.findOne({ siteId: worker.currentSiteId || 'DEMO-SITE-001' });

    const timestamp = new Date().toLocaleString('en-IN', {
      timeZone: 'Asia/Kolkata',
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });

    // Build GPS
    const gpsLat = workerGPS?.lat || site?.gpsCoordinates?.lat || 12.9716;
    const gpsLng = workerGPS?.lng || site?.gpsCoordinates?.lng || 77.5946;
    const mapsLink = `https://maps.google.com/?q=${gpsLat},${gpsLng}`;

    // Emergency message
    const emergencyMessage =
      `EMERGENCY ALERT — LaborLink\n` +
      `${worker.name} ne SOS trigger kiya hai.\n` +
      `Site: ${site?.name || 'Unknown Site'}\n` +
      `Address: ${site?.address || 'Unknown Address'}\n` +
      `GPS: ${mapsLink}\n` +
      `Samay: ${timestamp}\n` +
      `Turant site supervisor se contact karein.`;

    const workerMessage = `Madad aa rahi hai. Jahaan hain waheen rahiye. — LaborLink`;

    // Fire all simultaneously
    const actions = await Promise.allSettled([
      // A: Emergency contact 1
      worker.emergencyContact1?.phone
        ? sendSMS(worker.emergencyContact1.phone, emergencyMessage)
        : Promise.resolve({ skipped: true }),

      // B: Emergency contact 2
      worker.emergencyContact2?.phone
        ? sendSMS(worker.emergencyContact2.phone, emergencyMessage)
        : Promise.resolve({ skipped: true }),

      // C: Project manager
      site?.projectManagerPhone
        ? sendSMS(site.projectManagerPhone, emergencyMessage)
        : Promise.resolve({ skipped: true }),

      // D: Socket.io emit
      new Promise((resolve) => {
        if (io) {
          io.emit('sos:alert', {
            workerId,
            workerName: worker.name,
            siteName: site?.name || 'Unknown Site',
            siteGPS: { lat: gpsLat, lng: gpsLng },
            mapsLink,
            timestamp,
            triggerMethod,
          });
          console.log(`📡 SOS socket event emitted`);
        }
        resolve({ success: true });
      }),

      // E: Worker confirmation
      sendSMS(worker.phone, workerMessage),
    ]);

    // Map trigger method to valid enum values
    const methodMap = {
      'manual_button':                        'app_button',
      'automatic_safety_check_no_response':   'sms',
      'sms_reply_2':                          'sms',
      'demo':                                 'app_button',
      'app_button':                           'app_button',
      'ussd':                                 'ussd',
      'ivr':                                  'ivr',
      'sms':                                  'sms',
    };
    const validMethod = methodMap[triggerMethod] || 'app_button';

    // Generate incident ID
    const incidentId = await generateIncidentId();

    // Create SOSIncident — PERMANENT LEGAL RECORD
    const incident = new SOSIncident({
      incidentId,
      workerId,
      siteId: worker.currentSiteId || 'DEMO-SITE-001',
      triggerMethod: validMethod,
      triggerTime: new Date(),
      workerGPS: { lat: gpsLat, lng: gpsLng },
      siteGPS: { lat: gpsLat, lng: gpsLng },
      actionsCompleted: {
        smsContact1:         actions[0].status === 'fulfilled',
        smsContact2:         actions[1].status === 'fulfilled',
        callProjectManager:  actions[2].status === 'fulfilled',
        pushNotifSupervisor: actions[3].status === 'fulfilled',
        callbackWorker:      actions[4].status === 'fulfilled',
      },
      isAutomaticSafetyCheck: triggerMethod === 'automatic_safety_check_no_response',
      locked: true,
      legalFlag: true,
      deletable: false,
    });

    await incident.save();
    console.log(`✅ SOS Incident saved: ${incidentId}`);

    return {
      success: true,
      incidentId,
      actionsCompleted: incident.actionsCompleted,
    };

  } catch (err) {
    console.error(`❌ SOS trigger error:`, err);
    throw err;
  }
}

module.exports = { triggerSOS };

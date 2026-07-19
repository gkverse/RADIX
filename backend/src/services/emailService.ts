export async function sendIncidentAlert(
  email: string,
  incidentTitle: string,
  serviceName: string
): Promise<boolean> {
  try {
    console.log(`[email] Sending incident alert to ${email}`)

    const RESEND_API_KEY = process.env.RESEND_API_KEY

    if (!RESEND_API_KEY) {
      console.warn('[email] RESEND_API_KEY not configured - skipping')
      return false
    }

    const response = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${RESEND_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: 'alerts@engineering-intelligence.com',
        to: email,
        subject: `🚨 Incident Alert: ${incidentTitle}`,
        html: `
          <h2>Incident Detected</h2>
          <p><strong>Service:</strong> ${serviceName}</p>
          <p><strong>Issue:</strong> ${incidentTitle}</p>
          <p>Check your dashboard for details.</p>
        `,
      }),
    })

    if (!response.ok) {
      throw new Error(`Resend API error: ${response.status}`)
    }

    const data: any = await response.json()
    console.log(`[email] Alert sent: ${data.id}`)
    return true
  } catch (err: any) {
    console.error('[email] Failed to send alert:', err.message)
    return false
  }
}

export async function sendInviteEmail(
  email: string,
  projectName: string,
  inviteLink: string
): Promise<boolean> {
  try {
    console.log(`[email] Sending invite to ${email}`)

    const RESEND_API_KEY = process.env.RESEND_API_KEY

    if (!RESEND_API_KEY) {
      console.warn('[email] RESEND_API_KEY not configured - skipping')
      return false
    }

    const response = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${RESEND_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: 'invites@engineering-intelligence.com',
        to: email,
        subject: `You're invited to ${projectName}`,
        html: `
          <h2>You're Invited!</h2>
          <p>You've been invited to join <strong>${projectName}</strong></p>
          <p><a href="${inviteLink}">Accept Invitation</a></p>
        `,
      }),
    })

    if (!response.ok) {
      throw new Error(`Resend API error: ${response.status}`)
    }

    const data: any = await response.json()
    console.log(`[email] Invite sent: ${data.id}`)
    return true
  } catch (err: any) {
    console.error('[email] Failed to send invite:', err.message)
    return false
  }
}
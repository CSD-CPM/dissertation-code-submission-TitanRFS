"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { toast } from "sonner"
import { Mail, MessageSquare, Loader2 } from "lucide-react"
import { notificationApi } from "@/lib/api/notifications-complete"

export function TestNotificationPanel() {
  const [emailRecipient, setEmailRecipient] = useState("")
  const [emailSubject, setEmailSubject] = useState("Test Email from AgriManager")
  const [emailContent, setEmailContent] = useState("This is a test email to verify your email configuration is working correctly!")
  const [smsRecipient, setSmsRecipient] = useState("")
  const [smsContent, setSmsContent] = useState("This is a test SMS from AgriManager. Your SMS configuration is working!")
  const [isEmailSending, setIsEmailSending] = useState(false)
  const [isSmsSending, setIsSmsSending] = useState(false)

  const handleSendTestEmail = async () => {
    if (!emailRecipient) {
      toast.error("Please enter an email address")
      return
    }

    setIsEmailSending(true)
    try {
      const result = await notificationApi.testChannel({
        channel: 'email',
        recipient: emailRecipient,
        subject: emailSubject,
        content: emailContent
      })

      if (result.success) {
        toast.success(`Test email sent successfully to ${emailRecipient}`)
      } else {
        toast.error(result.data.error || "Failed to send test email")
      }
    } catch (error: any) {
      toast.error(error.response?.data?.message || "Failed to send test email")
    } finally {
      setIsEmailSending(false)
    }
  }

  const handleSendTestSMS = async () => {
    if (!smsRecipient) {
      toast.error("Please enter a phone number (with country code, e.g., +1234567890)")
      return
    }

    setIsSmsSending(true)
    try {
      const result = await notificationApi.testChannel({
        channel: 'sms',
        recipient: smsRecipient,
        content: smsContent
      })

      if (result.success) {
        toast.success(`Test SMS sent successfully to ${smsRecipient}`)
      } else {
        toast.error(result.data.error || "Failed to send test SMS")
      }
    } catch (error: any) {
      toast.error(error.response?.data?.message || "Failed to send test SMS")
    } finally {
      setIsSmsSending(false)
    }
  }

  return (
    <div className="grid gap-6 md:grid-cols-2">
      {/* Email Test Section */}
      <div className="space-y-4">
        <div className="flex items-center gap-2">
          <Mail className="h-5 w-5 text-blue-600" />
          <h3 className="text-lg font-semibold">Test Email</h3>
        </div>
        
        <div className="space-y-3">
          <div>
            <Label htmlFor="email-recipient">Recipient Email</Label>
            <Input
              id="email-recipient"
              type="email"
              placeholder="your@email.com"
              value={emailRecipient}
              onChange={(e) => setEmailRecipient(e.target.value)}
            />
          </div>

          <div>
            <Label htmlFor="email-subject">Subject</Label>
            <Input
              id="email-subject"
              type="text"
              value={emailSubject}
              onChange={(e) => setEmailSubject(e.target.value)}
            />
          </div>

          <div>
            <Label htmlFor="email-content">Message</Label>
            <Textarea
              id="email-content"
              rows={4}
              value={emailContent}
              onChange={(e) => setEmailContent(e.target.value)}
            />
          </div>

          <Button 
            onClick={handleSendTestEmail} 
            disabled={isEmailSending}
            className="w-full"
          >
            {isEmailSending ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Sending...
              </>
            ) : (
              <>
                <Mail className="mr-2 h-4 w-4" />
                Send Test Email
              </>
            )}
          </Button>
        </div>
      </div>

      {/* SMS Test Section */}
      <div className="space-y-4">
        <div className="flex items-center gap-2">
          <MessageSquare className="h-5 w-5 text-green-600" />
          <h3 className="text-lg font-semibold">Test SMS</h3>
        </div>
        
        <div className="space-y-3">
          <div>
            <Label htmlFor="sms-recipient">Recipient Phone Number</Label>
            <Input
              id="sms-recipient"
              type="tel"
              placeholder="+1234567890"
              value={smsRecipient}
              onChange={(e) => setSmsRecipient(e.target.value)}
            />
            <p className="text-xs text-muted-foreground mt-1">
              Include country code (e.g., +1 for US)
            </p>
          </div>

          <div>
            <Label htmlFor="sms-content">Message</Label>
            <Textarea
              id="sms-content"
              rows={4}
              value={smsContent}
              onChange={(e) => setSmsContent(e.target.value)}
              maxLength={160}
            />
            <p className="text-xs text-muted-foreground mt-1">
              {smsContent.length}/160 characters
            </p>
          </div>

          <Button 
            onClick={handleSendTestSMS} 
            disabled={isSmsSending}
            className="w-full"
          >
            {isSmsSending ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Sending...
              </>
            ) : (
              <>
                <MessageSquare className="mr-2 h-4 w-4" />
                Send Test SMS
              </>
            )}
          </Button>
        </div>
      </div>
    </div>
  )
}


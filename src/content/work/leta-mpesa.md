---
# Figma "Inner Page — Leta M-Pesa Mini App (draft)" 4307:55904, enumerated Nov 28, 2026. Every image box
# is exported whole from Figma at 2x (public/work/leta-mpesa/).
title: Boosting conversion on the Leta Express M-Pesa mini-app
name: Leta M-Pesa Mini App
summary: Simplifying delivery booking and payment in the Leta Express mini-app inside M-PESA cut time to value by 69% and raised open-to-delivery conversion from 4.7% to 15%.
order: 2
tags:
  - Leta Technologies
  - Mobile
  - B2B & B2C
facts:
  role: Lead Product Designer
  platform: Mobile
  tools: Claude, Figma Make, Nano Banana Pro, Flora AI
  timeline: January - April 2026
metrics:
  - value: 69% faster
    label: Time to first delivery
  - value: 3x conversion
    label: From 4.7% to 15% of app visitors
# Figma hero 4307:55907 (Amber/200, no stroke).
hero:
  kind: image
  src: /work/leta-mpesa/hero.webp
  alt: Two screens of the Leta Express mini app, the Home page with operating hours and a delivery in transit.
# The work card's tile colour (ProjectGrid), so the hero matches the card it opened from.
heroTile: var(--color-amber-200)
overview:
  body: |-
    Leta's mini app lets merchants and everyday users in Kenya request, pay for and track last-mile deliveries inside the M-PESA app, where they already buy airtime, send money and take loans. I led the design in a one-week sprint, a third of the usual three weeks, using AI for journeys, PRDs and visual assets. After launch, few merchants who opened the app booked a delivery. I cut the steps on that path, which reduced time to value by 69% and raised conversion from 4.7% to 15%.
  visuals:
    - kind: image
      src: /work/leta-mpesa/layers/overview-bg.webp
      phones:
        - { src: /work/leta-mpesa/layers/overview-0.webp, x: 149, y: 48, w: 226.5, h: 352, full: { src: /work/leta-mpesa/phones/overview-0.webp, x: 60, y: 150, w: 276, h: 541.4, clip: 79.23 }, from: below }
        - { src: /work/leta-mpesa/layers/overview-1.webp, x: 399.5, y: 0, w: 226, h: 352, full: { src: /work/leta-mpesa/phones/overview-1.webp, x: 374, y: -40, w: 276, h: 542.4, clip: 79.25 }, from: above }
        - { src: /work/leta-mpesa/layers/overview-2.webp, x: 649.5, y: 48, w: 226, h: 352, full: { src: /work/leta-mpesa/phones/overview-2.webp, x: 688, y: 150, w: 276, h: 542.4, clip: 79.25 }, from: below }
      alt: "Three screens of the mini app: a completed delivery with its timeline, the Deliveries status filter, and a driver back at pickup with the secure PIN."
problem:
  findings:
    - icon: hand-tap
      title: Too many steps
      body: Only 4.7% of merchants who opened the mini app went on to create a delivery. The path from entering the app to booking one had too many screens and taps.
    - icon: credit-card-off
      title: Failed payments
      body: A low M-PESA balance or an interrupted payment failed the delivery, and the merchant had to create it again from the start.
    - icon: sunset
      title: Limited operating hours
      body: Riders were available from 8am to 10pm daily and users, unaware of these hours, tried to create deliveries outside this window and reached dead ends.
  hmw: How might we simplify delivery booking, clarify rider availability, and help users recover from payment failures without starting over?
  hmwImage: /work/leta-design-system/hmw-illustration.webp
  visuals:
    - kind: image
      src: /work/leta-mpesa/flow-map.webp
      mobile: { src: /work/leta-mpesa/flow-map-phone.webp, box: [1024, 700] }
      alt: A flow map of creating a delivery, from Home to payment.
      caption: Creating a delivery flow map
sections:
  - title: Reducing taps
    steps:
      - title: Onboarding and home page revamp
        body: Booking meant moving through several screens and tabs before paying. Inside a super app, where people arrive with one goal and leave quickly, every extra screen cost us users. The previous onboarding carousel became a single screen with the core promise and one button.
        visuals:
          - kind: image
            src: /work/leta-mpesa/layers/reducing-1-0a-bg.webp
            phones:
              - { src: /work/leta-mpesa/layers/reducing-1-0a-0.webp, x: 277.5, y: 34, w: 215.5, h: 366, full: { src: /work/leta-mpesa/phones/reducing-1-0a-0.webp, x: 80, y: 72, w: 400, h: 784.6, clip: 86.58 }, from: below }
              - { src: /work/leta-mpesa/layers/reducing-1-0a-1.webp, x: 533, y: 34, w: 215, h: 366, full: { src: /work/leta-mpesa/phones/reducing-1-0a-1.webp, x: 544, y: 72, w: 400, h: 785.4, clip: 86.70 }, from: below }
            alt: The new single onboarding screen beside the redesigned Home page.
            caption: New feature copy for merchants and everyday users, plus a refreshed homepage to help more users start a booking.
          - kind: image
            src: /work/leta-mpesa/layers/reducing-1-0b-bg.webp
            phones:
              - { src: /work/leta-mpesa/layers/reducing-1-0b-0.webp, x: 54, y: 11, w: 195, h: 383, full: { src: /work/leta-mpesa/phones/reducing-1-0b-0.webp, x: 150, y: 44, w: 328, h: 644.6, clip: 99.93 }, from: below }
              - { src: /work/leta-mpesa/layers/reducing-1-0b-1.webp, x: 289, y: 11, w: 195, h: 383, full: { src: /work/leta-mpesa/phones/reducing-1-0b-1.webp, x: 546, y: 44, w: 328, h: 644.6, clip: 99.93 }, from: below }
              - { src: /work/leta-mpesa/layers/reducing-1-0b-2.webp, x: 524, y: 11, w: 195, h: 383, full: { src: /work/leta-mpesa/phones/reducing-1-0b-2.webp, x: 150, y: 712, w: 328, h: 644.6, clip: 99.93 }, from: below }
              - { src: /work/leta-mpesa/layers/reducing-1-0b-3.webp, x: 759, y: 11, w: 195, h: 383, full: { src: /work/leta-mpesa/phones/reducing-1-0b-3.webp, x: 546, y: 712, w: 328, h: 644.6, clip: 99.93 }, from: below }
            alt: The three old onboarding carousel screens and the old Home page.
            caption: Previous onboarding carousels
        after: The old Home was an empty state with one Create Delivery button at the top and the tab bar at the bottom. Analytics and user interviews revealed that users scan the middle of the screen and because it was empty, many drifted into other tabs and away from booking, or opened Create Delivery with no reason to push through its many screens.
      - title: Simplifying delivery booking
        body: |-
          The redesigned homepage offers two ways to start a booking: enter a destination in the “Where to deliver?” address card or choose from the “What are you sending?” tiles below. The address card shows the pickup point and uses a familiar ride-hailing pattern, while the tiles sit within easy thumb reach. The destination entered or item selected is pre-filled when entering delivery details.
        visuals:
          - kind: image
            src: /work/leta-mpesa/layers/reducing-1-1-bg.webp
            phones:
              - { src: /work/leta-mpesa/layers/reducing-1-1-0.webp, x: 149, y: 26, w: 215, h: 374, full: { src: /work/leta-mpesa/phones/reducing-1-1-0.webp, x: 36, y: 60, w: 296, h: 581.2, clip: 88.60 }, from: below }
              - { src: /work/leta-mpesa/layers/reducing-1-1-1.webp, x: 404.5, y: 26, w: 215, h: 374, full: { src: /work/leta-mpesa/phones/reducing-1-1-1.webp, x: 364, y: 60, w: 296, h: 581.2, clip: 88.60 }, from: below }
              - { src: /work/leta-mpesa/layers/reducing-1-1-2.webp, x: 659.5, y: 26, w: 215, h: 374, full: { src: /work/leta-mpesa/phones/reducing-1-1-2.webp, x: 692, y: 60, w: 296, h: 581.2, clip: 88.60 }, from: below }
            alt: Three Create Delivery screens, with the receiver and item sections sliding in once both addresses are set.
            caption: Once both addresses are set, the receiver and item sections slide in on the same screen
        after: Two decisions addressed pickup failures and insurance costs. Size and weight fields, with preselected defaults, gave delivery partners the details to assign suitable vehicles and avoid sending bicycles for packages they could not carry. An optional KES 30 fee was introduced to help recover insurance costs; users received the same coverage whether they paid or not.
      - title: Faster review and payment
        body: I simplified the cluttered Review Delivery screen, grouping pickup, drop-off and item details near the map, and pickup notes with delivery instructions. Payment and essential information sat at the bottom, where session recordings showed users checked costs. Drop-offs decreased after the redesign.
        visuals:
          - kind: image
            src: /work/leta-mpesa/layers/reducing-1-2a-bg.webp
            phones:
              - { src: /work/leta-mpesa/layers/reducing-1-2a-0.webp, x: 54, y: 11, w: 195, h: 383, full: { src: /work/leta-mpesa/phones/reducing-1-2a-0.webp, x: 150, y: 44, w: 328, h: 644.6, clip: 99.93 }, from: below }
              - { src: /work/leta-mpesa/layers/reducing-1-2a-1.webp, x: 289, y: 11, w: 195, h: 383, full: { src: /work/leta-mpesa/phones/reducing-1-2a-1.webp, x: 546, y: 44, w: 328, h: 644.6, clip: 99.93 }, from: below }
              - { src: /work/leta-mpesa/layers/reducing-1-2a-2.webp, x: 524, y: 11, w: 195, h: 383, full: { src: /work/leta-mpesa/phones/reducing-1-2a-2.webp, x: 150, y: 712, w: 328, h: 644.6, clip: 99.93 }, from: below }
              - { src: /work/leta-mpesa/layers/reducing-1-2a-3.webp, x: 759, y: 11, w: 195, h: 383, full: { src: /work/leta-mpesa/phones/reducing-1-2a-3.webp, x: 546, y: 712, w: 328, h: 644.6, clip: 99.93 }, from: below }
            alt: The redesigned Review Delivery screen at two scroll positions, the delivery checklist and Edit Locations.
            caption: Leta Express runs inside M-PESA, merchants and everyday users pay directly from their wallet balance before a delivery is created.
          - kind: image
            src: /work/leta-mpesa/layers/reducing-1-2b-bg.webp
            note: { src: /work/leta-mpesa/phones/annotation.webp, x: 800, y: 250, w: 205 }
            phones:
              - { src: /work/leta-mpesa/layers/reducing-1-2b-0.webp, x: 192.5, y: 22, w: 192, h: 378, full: { src: /work/leta-mpesa/phones/reducing-1-2b-0.webp, x: 24, y: 60, w: 244, h: 536.3, clip: 89.57 }, from: below }
              - { src: /work/leta-mpesa/layers/reducing-1-2b-1.webp, x: 424.5, y: 22, w: 192, h: 378, full: { src: /work/leta-mpesa/phones/reducing-1-2b-1.webp, x: 284, y: 60, w: 244, h: 536.3, clip: 89.57 }, from: below }
              - { src: /work/leta-mpesa/layers/reducing-1-2b-2.webp, x: 656.5, y: 22, w: 192, h: 378, full: { src: /work/leta-mpesa/phones/reducing-1-2b-2.webp, x: 544, y: 60, w: 244, h: 536.3, clip: 89.57 }, from: below }
            alt: The previous Review Delivery screen across three long scrolls, with a note that the new version combines them.
            caption: The previous Review Delivery screen was cluttered and required too much scrolling, especially on smaller devices.
  - title: Edge cases
    steps:
      - title: Failed payments
        body: With upfront M-PESA payments, a low balance or interrupted payment meant starting over. Unpaid bookings are saved as Unpaid Deliveries for 24 hours, letting users complete payment from Home or Deliveries without re-entering their details.
        visuals:
          - kind: image
            src: /work/leta-mpesa/layers/edge-2-0-bg.webp
            phones:
              - { src: /work/leta-mpesa/layers/edge-2-0-0.webp, x: 62, y: 11, w: 195.5, h: 383, full: { src: /work/leta-mpesa/phones/edge-2-0-0.webp, x: 150, y: 44, w: 328, h: 643.4, clip: 99.87 }, from: below }
              - { src: /work/leta-mpesa/layers/edge-2-0-1.webp, x: 297, y: 11, w: 195.5, h: 383, full: { src: /work/leta-mpesa/phones/edge-2-0-1.webp, x: 546, y: 44, w: 328, h: 643.4, clip: 99.87 }, from: below }
              - { src: /work/leta-mpesa/layers/edge-2-0-2.webp, x: 532, y: 11, w: 195.5, h: 383, full: { src: /work/leta-mpesa/phones/edge-2-0-2.webp, x: 150, y: 712, w: 328, h: 643.4, clip: 99.87 }, from: below }
              - { src: /work/leta-mpesa/layers/edge-2-0-3.webp, x: 767, y: 11.5, w: 195.5, h: 383, full: { src: /work/leta-mpesa/phones/edge-2-0-3.webp, x: 546, y: 712, w: 328, h: 643.4, clip: 99.87 }, from: below }
            alt: Payment unsuccessful, Home with an unpaid deliveries banner, the Unpaid Deliveries list, and Review Delivery prompting to complete payment.
            caption: Completing payment for unpaid deliveries
      - title: Limited operating hours
        body: The booking flow hadn’t accounted for the 10 p.m. cut-off, leaving after-hours users at a dead end. We now show our operating hours (8 a.m.–10 p.m.) and let users book after hours. The final screen asks them to return to pay from 8 a.m., and we send an SMS reminder when service resumes.
        visuals:
          - kind: image
            src: /work/leta-mpesa/layers/edge-2-1-bg.webp
            phones:
              - { src: /work/leta-mpesa/layers/edge-2-1-0.webp, x: 62, y: 11, w: 195, h: 383, full: { src: /work/leta-mpesa/phones/edge-2-1-0.webp, x: 150, y: 44, w: 328, h: 644.6, clip: 99.93 }, from: below }
              - { src: /work/leta-mpesa/layers/edge-2-1-1.webp, x: 297, y: 11, w: 195, h: 383, full: { src: /work/leta-mpesa/phones/edge-2-1-1.webp, x: 546, y: 44, w: 328, h: 644.6, clip: 99.93 }, from: below }
              - { src: /work/leta-mpesa/layers/edge-2-1-2.webp, x: 532, y: 11, w: 195, h: 383, full: { src: /work/leta-mpesa/phones/edge-2-1-2.webp, x: 150, y: 712, w: 328, h: 644.6, clip: 99.93 }, from: below }
              - { src: /work/leta-mpesa/layers/edge-2-1-3.webp, x: 767, y: 11, w: 195, h: 383, full: { src: /work/leta-mpesa/phones/edge-2-1-3.webp, x: 546, y: 712, w: 328, h: 644.6, clip: 99.93 }, from: below }
            alt: Home showing rider hours, the operating hours sheet, Review Delivery saying riders are off until 8 AM, and Home with a banner to pay from 8 AM.
            caption: Booking deliveries outside operating hours
      - title: Managing delays & returning packages
        body: To reduce uncertainty when searching for drivers, I introduced timed status updates that acknowledged delays and reassured users that the search continued, helping users wait rather than cancel. For failed deliveries, the app also guided senders through returns, letting them pay the return fee and share a payment confirmation code with the driver before receiving their package back.
        visuals:
          - kind: image
            src: /work/leta-mpesa/layers/edge-2-2a-bg.webp
            phones:
              - src: /work/leta-mpesa/layers/edge-2-2a-0.webp
                x: 150
                y: 53
                w: 215
                h: 347
                full: { src: /work/leta-mpesa/phones/edge-2-2a-0.webp, x: 36, y: 60, w: 296, h: 581.2, clip: 82.20 }
                from: below
                overlay: { src: /work/leta-mpesa/finding-drivers.webp, still: /work/leta-mpesa/finding-drivers-still.webp, x: 23.256, y: 54.755, w: 51.628, ratio: 1.7619 }
                dots: { vb: [430, 694], cover: [250, 541, 19, 9], cx: [254.57, 259.77, 265.01], cy: 545.47, r: 1.47 }
              - src: /work/leta-mpesa/layers/edge-2-2a-1.webp
                x: 405
                y: 53
                w: 215
                h: 347
                full: { src: /work/leta-mpesa/phones/edge-2-2a-1.webp, x: 364, y: 60, w: 296, h: 581.2, clip: 82.20 }
                from: below
                dots: { vb: [430, 694], cover: [309, 310, 19, 9], cx: [313.56, 318.76, 324.0], cy: 314.78, r: 1.47 }
              - { src: /work/leta-mpesa/layers/edge-2-2a-2.webp, x: 660, y: 53, w: 215, h: 347, full: { src: /work/leta-mpesa/phones/edge-2-2a-2.webp, x: 692, y: 60, w: 296, h: 581.2, clip: 82.20 }, from: below }
            alt: Searching for drivers, with timed updates saying it is taking longer than usual and that driver availability is limited.
            caption: Searching for drivers
          - kind: image
            src: /work/leta-mpesa/layers/edge-2-2b-bg.webp
            phones:
              - { src: /work/leta-mpesa/layers/edge-2-2b-0.webp, x: 63, y: 17, w: 224, h: 383, full: { src: /work/leta-mpesa/phones/edge-2-2b-0.webp, x: 150, y: 44, w: 328, h: 644.6, clip: 87.00 }, from: below }
              - { src: /work/leta-mpesa/layers/edge-2-2b-1.webp, x: 287, y: 17, w: 225, h: 383, full: { src: /work/leta-mpesa/phones/edge-2-2b-1.webp, x: 546, y: 44, w: 328, h: 641.5, clip: 87.04 }, from: below }
              - { src: /work/leta-mpesa/layers/edge-2-2b-2.webp, x: 512, y: 17, w: 224, h: 383, full: { src: /work/leta-mpesa/phones/edge-2-2b-2.webp, x: 150, y: 712, w: 328, h: 644.6, clip: 87.00 }, from: below }
              - { src: /work/leta-mpesa/layers/edge-2-2b-3.webp, x: 736, y: 17, w: 224, h: 383, full: { src: /work/leta-mpesa/phones/edge-2-2b-3.webp, x: 546, y: 712, w: 328, h: 644.6, clip: 87.00 }, from: below }
            alt: Delivery failed with the driver returning, paying the return fee, sharing the secure PIN at pickup, and the return complete.
            caption: Receiving a package after a failed drop-off
  - title: What’s next
    steps:
      - title: Live tracking for the receiver
        body: Every delivery will send the receiver an SMS with a tracking link. It opens in a browser, so the receiver won't need M-PESA or the mini app. They'll see who sent the package, a live map once a driver has picked up the package, estimated arrival time, the driver's details, and a PIN to give at the door.
        visuals:
          - kind: image
            src: /work/leta-mpesa/layers/next-3-0a-bg.webp
            phones:
              - { src: /work/leta-mpesa/layers/next-3-0a-0.webp, x: 180, y: 27, w: 195, h: 373, full: { src: /work/leta-mpesa/phones/next-3-0a-0.webp, x: 36, y: 60, w: 296, h: 581.8, clip: 97.33 }, from: below }
              - { src: /work/leta-mpesa/layers/next-3-0a-1.webp, x: 415, y: 27, w: 195, h: 373, full: { src: /work/leta-mpesa/phones/next-3-0a-1.webp, x: 364, y: 60, w: 296, h: 581.8, clip: 97.33 }, from: below }
              - { src: /work/leta-mpesa/layers/next-3-0a-2.webp, x: 650, y: 27, w: 195, h: 373, full: { src: /work/leta-mpesa/phones/next-3-0a-2.webp, x: 692, y: 60, w: 296, h: 581.8, clip: 97.33 }, from: below }
            alt: The receiver's tracking page while the order is prepared, on the way and on arrival, each showing the secure PIN.
            caption: The PIN stays visible at every stage, so the receiver has it ready when the driver arrives.
          - kind: image
            src: /work/leta-mpesa/layers/next-3-0b-bg.webp
            phones:
              - { src: /work/leta-mpesa/layers/next-3-0b-0.webp, x: 64, y: 27, w: 224, h: 373, full: { src: /work/leta-mpesa/phones/next-3-0b-0.webp, x: 150, y: 44, w: 328, h: 644.6, clip: 84.73 }, from: below }
              - { src: /work/leta-mpesa/layers/next-3-0b-1.webp, x: 288, y: 27, w: 224, h: 373, full: { src: /work/leta-mpesa/phones/next-3-0b-1.webp, x: 546, y: 44, w: 328, h: 644.6, clip: 84.73 }, from: below }
              - { src: /work/leta-mpesa/layers/next-3-0b-2.webp, x: 512, y: 27, w: 224, h: 373, full: { src: /work/leta-mpesa/phones/next-3-0b-2.webp, x: 150, y: 712, w: 328, h: 644.6, clip: 84.73 }, from: below }
              - { src: /work/leta-mpesa/layers/next-3-0b-3.webp, x: 736, y: 27, w: 224, h: 373, full: { src: /work/leta-mpesa/phones/next-3-0b-3.webp, x: 546, y: 712, w: 328, h: 644.6, clip: 84.73 }, from: below }
            alt: The receiver's tracking page for a delivery that could not be completed, and a completed delivery being rated.
            caption: Handling failed & completed deliveries
        after: 'When a package comes from a merchant account, the receiver will be able to rate two things once it arrives: the delivery and the items. Delivery ratings come with quick tags such as driver behaviour and delivery speed. Item ratings can include a short written review.'
      - title: Ratings for merchants
        body: Merchants will see their average rating and review count on their Profile, and can open the full list to filter by date or rating. For small sellers who don't have a shop or website, this is their first public record of how customers feel, and a reason to keep sending through Leta Express.
        visuals:
          - kind: image
            src: /work/leta-mpesa/layers/next-3-1-bg.webp
            phones:
              - { src: /work/leta-mpesa/layers/next-3-1-0.webp, x: 149, y: 48, w: 226.5, h: 352, full: { src: /work/leta-mpesa/phones/next-3-1-0.webp, x: 60, y: 150, w: 276, h: 541.4, clip: 79.23 }, from: below }
              - { src: /work/leta-mpesa/layers/next-3-1-1.webp, x: 399.5, y: 0, w: 226, h: 352, full: { src: /work/leta-mpesa/phones/next-3-1-1.webp, x: 374, y: -40, w: 276, h: 542.4, clip: 79.25 }, from: above }
              - { src: /work/leta-mpesa/layers/next-3-1-2.webp, x: 649.5, y: 48, w: 226, h: 352, full: { src: /work/leta-mpesa/phones/next-3-1-2.webp, x: 688, y: 150, w: 276, h: 542.4, clip: 79.25 }, from: below }
            alt: A merchant's Profile with a 4.5 rating, the full list of reviews, and item ratings with the reviews filter.
      - title: Referrals
        body: Merchants and everyday senders will get a personal code to share. When five friends each send their first delivery using that code, the sender's next delivery is free.
        visuals:
          - kind: image
            src: /work/leta-mpesa/layers/next-3-2-bg.webp
            phones:
              - { src: /work/leta-mpesa/layers/next-3-2-0.webp, x: 288, y: 18, w: 204, h: 382, full: { src: /work/leta-mpesa/phones/next-3-2-0.webp, x: 80, y: 72, w: 400, h: 784.6, clip: 95.46 }, from: below }
              - { src: /work/leta-mpesa/layers/next-3-2-1.webp, x: 532, y: 18, w: 204, h: 382, full: { src: /work/leta-mpesa/phones/next-3-2-1.webp, x: 544, y: 72, w: 400, h: 784.6, clip: 95.46 }, from: below }
            alt: The referral screen with a personal code and five-friend progress, and the free delivery unlocked.
takeaways:
  - title: Conversion came from removing friction
    body: |-
      Removing steps helped conversion more than any visual change. Saving people’s progress meant a failure became a delay, not a reason to start over. I also learned to ask about real-world limits earlier: rider availability was our biggest blind spot, and we’d missed it in planning.
---

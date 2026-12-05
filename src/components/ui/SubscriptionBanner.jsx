import { formatDate } from "@/lib/format";

// Message at the top of the dashboard for clinic users:
// - red when the subscription has expired or was cancelled
// - amber when 7 days or fewer are left
// Shows nothing otherwise, to keep the screen quiet.
export default function SubscriptionBanner({ subscription }) {
  if (!subscription) return null;

  if (subscription.isBlocked) {
    return (
      <div className="banner banner-danger" role="alert">
        <strong>{subscription.status === "cancelled" ? "Your subscription was cancelled." : "Your subscription has expired."}</strong>{" "}
        The system is locked until it is renewed. Please contact support.
      </div>
    );
  }

  if (subscription.daysLeft <= 7) {
    const when = subscription.daysLeft <= 0 ? "today" : `in ${subscription.daysLeft} day${subscription.daysLeft === 1 ? "" : "s"}`;
    return (
      <div className="banner banner-warn" role="status">
        <strong>Your {subscription.planName} {subscription.status === "trial" ? "trial" : "plan"} ends {when}</strong>{" "}
        ({formatDate(subscription.endsAt)}). Contact support to continue without interruption.
      </div>
    );
  }
  return null;
}

import { Users, ExternalLink } from "lucide-react";

export default function Subscribers() {
  return (
    <div className="max-w-4xl mx-auto">
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Subscribers</h1>
        <p className="text-slate-600 dark:text-slate-400 mt-1">Manage your newsletter subscribers</p>
      </div>

      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-8 text-center shadow-sm">
        <div className="w-16 h-16 bg-indigo-100 dark:bg-indigo-900/30 rounded-full flex items-center justify-center mx-auto mb-6">
          <Users className="w-8 h-8 text-indigo-600 dark:text-indigo-400" />
        </div>
        <h2 className="text-xl font-bold text-slate-900 dark:text-white mb-2">Managed via Mailchimp</h2>
        <p className="text-slate-600 dark:text-slate-400 mb-8 max-w-md mx-auto">
          Your newsletter subscriptions are handled directly through Mailchimp. To view your subscriber list, send campaigns, or manage your audience, please visit your Mailchimp dashboard.
        </p>
        <a 
          href="https://admin.mailchimp.com/audience/" 
          target="_blank" 
          rel="noopener noreferrer"
          className="inline-flex items-center gap-2 px-6 py-3 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-medium transition-colors shadow-sm"
        >
          Open Mailchimp Dashboard
          <ExternalLink className="w-4 h-4" />
        </a>
      </div>
    </div>
  );
}

import nodemailer, { type Transporter } from 'nodemailer';
import { mailFrom, nodemailerConfig, node_env } from './config';

export const emailConfig = {
  from: {
    name: mailFrom?.name || 'PDF RAG System',
    address: mailFrom?.address,
  },
};

export function isMailConfigured(): boolean {
  return Boolean(
    nodemailerConfig?.host &&
      nodemailerConfig?.auth?.user &&
      nodemailerConfig?.auth?.pass &&
      emailConfig.from?.address
  );
}

let transporter: Transporter | undefined;

export function getTransporter(): Transporter | null {
  if (!isMailConfigured()) {
    return null;
  }

  if (!transporter) {
    const transportOptions: {
      host?: string;
      port: number;
      secure: boolean;
      auth: { user: string; pass: string };
      ignoreTLS?: boolean;
    } = {
      host: nodemailerConfig.host,
      port: parseInt(String(nodemailerConfig.port), 10) || 587,
      secure: Boolean(nodemailerConfig.secure),
      auth: {
        user: nodemailerConfig.auth.user!,
        pass: nodemailerConfig.auth.pass!,
      },
    };

    if (node_env === 'development' && process.env.MAIL_IGNORE_TLS === 'true') {
      transportOptions.ignoreTLS = true;
    }

    transporter = nodemailer.createTransport(transportOptions);

    transporter.verify((error) => {
      if (error) {
        console.log('Error with email configuration:', error.message);
      } else {
        console.log('Email server is ready to take messages');
      }
    });
  }

  return transporter;
}

export function getMailFromAddress(): string {
  const { name, address } = emailConfig.from;
  return `"${name}" <${address}>`;
}
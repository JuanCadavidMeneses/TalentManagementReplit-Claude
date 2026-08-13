import React, { useState } from 'react';
import {
  Box,
  Typography,
  TextField,
  Paper,
  Alert,
} from '@mui/material';
import { formFieldSx, FormFieldLabel } from '@/styles/shared';
import { IqorPrimaryButton, IqorSecondaryButton } from '@/components/iqorDialog';

interface ChangePasswordProps {
  onClose: () => void;
}

export const ChangePassword: React.FC<ChangePasswordProps> = ({ onClose }) => {
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async () => {
    setError('');

    if (!currentPassword || !newPassword || !confirmPassword) {
      setError('All fields are required');
      return;
    }

    if (newPassword !== confirmPassword) {
      setError('New passwords do not match');
      return;
    }

    if (newPassword.length < 8) {
      setError('New password must be at least 8 characters');
      return;
    }

    setLoading(true);

    try {
      await new Promise(resolve => setTimeout(resolve, 1000));

      setSuccess(true);
      setTimeout(() => {
        onClose();
      }, 1500);
    } catch (err) {
      setError('Failed to change password. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Box data-testid="change-password__root" sx={{
      width: '100%',
      maxWidth: "var(--spacing-512)",
      margin: '0 auto',
      padding: { xs: 'var(--spacing-4)', md: 'var(--spacing-8)' },
    }}>
      <Paper
        data-testid="change-password__container"
        elevation={0}
        sx={{
          backgroundColor: 'var(--background-neutral-subtle)',
          padding: { xs: 'var(--spacing-4)', md: 'var(--spacing-8)' },
          borderRadius: 'var(--border-radius-4)',
          border: 'var(--stroke-1) solid var(--border-neutral-soft)',
        }}
      >
        <Box
          data-testid="change-password__header"
          sx={{
            backgroundColor: 'var(--background-primary-main)',
            padding: 'var(--spacing-4)',
            marginBottom: 'var(--spacing-4)',
            borderRadius: 'var(--border-radius-4)',
          }}
        >
          <Typography
            className="font-style-14"
            sx={{ color: 'var(--text-softer)' }}
          >
            Change Password
          </Typography>
        </Box>

        {success && (
          <Alert data-testid="change-password__success-alert" severity="success" sx={{ marginBottom: 'var(--spacing-4)' }}>
            Password changed successfully!
          </Alert>
        )}

        {error && (
          <Alert data-testid="change-password__error-alert" severity="error" sx={{ marginBottom: 'var(--spacing-4)' }}>
            {error}
          </Alert>
        )}

        <Box data-testid="change-password__form" sx={{ display: 'flex', flexDirection: 'column', gap: 'var(--spacing-12)' }}>
          <Box>
            <FormFieldLabel text="Current Password" required />
            <TextField
              data-testid="change-password__current-password-input"
              type="password"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              fullWidth
              sx={formFieldSx}
            />
          </Box>

          <Box>
            <FormFieldLabel text="New Password" required />
            <TextField
              data-testid="change-password__new-password-input"
              type="password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              fullWidth
              helperText="Must be at least 8 characters."
              sx={formFieldSx}
            />
          </Box>

          <Box>
            <FormFieldLabel text="Confirm New Password" required />
            <TextField
              data-testid="change-password__confirm-password-input"
              type="password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              fullWidth
              sx={formFieldSx}
            />
          </Box>

          <Box sx={{ display: 'flex', gap: 'var(--spacing-4)', marginTop: 'var(--spacing-2)' }}>
            <IqorSecondaryButton
              data-testid="change-password__cancel-button"
              onClick={onClose}
              sx={{ flex: 1, height: { xs: 'var(--spacing-40)', md: 'var(--spacing-44)' } }}
            >
              Cancel
            </IqorSecondaryButton>
            <IqorPrimaryButton
              data-testid="change-password__submit-button"
              onClick={handleSubmit}
              disabled={loading}
              sx={{ flex: 1, height: { xs: 'var(--spacing-40)', md: 'var(--spacing-44)' } }}
            >
              {loading ? 'Changing...' : 'Change Password'}
            </IqorPrimaryButton>
          </Box>
        </Box>
      </Paper>
    </Box>
  );
};

import { useState, useEffect } from 'react';
import {
  Dialog,
  DialogContent,
  Box,
  Typography,
  IconButton,
  FormControl,
  Select,
  MenuItem,
  Checkbox,
  FormControlLabel,
  Button,
  Chip,
  Divider,
  TextField,
  Autocomplete,
} from '@mui/material';
import AddEmployeeBorderFilled from '@/assets/icons/AddEmployeeBorderFilled.svg';
import CloseBorderFilled from '@/assets/icons/CloseBorderFilled.svg';
import { Employee } from '../../lib/data/employees';
import { PreviewModal } from '../employeeLetterV4/PreviewModal';
import { V4Template } from '../employeeLetterV4/types';

interface GenerateLetterModalProps {
  open: boolean;
  onClose: () => void;
  employee: Employee;
}

interface LetterTemplate {
  id: string;
  name: string;
  htmlContent: string;
  geo: string;
}

interface HRToken {
  id: string;
  name: string;
  tokenKey: string;
  category: string;
  dataType: string;
}

export function GenerateLetterModal({ open, onClose, employee }: GenerateLetterModalProps) {
  const [letterType, setLetterType] = useState('');
  const [templates, setTemplates] = useState<LetterTemplate[]>([]);
  const [tokens, setTokens] = useState<HRToken[]>([]);
  const [selectedTokens, setSelectedTokens] = useState<HRToken[]>([]);
  const [saveToProfile, setSaveToProfile] = useState(true);
  const [emailEmployee, setEmailEmployee] = useState(false);
  const [showPreview, setShowPreview] = useState(false);
  const [previewContent, setPreviewContent] = useState('');

  useEffect(() => {
    loadTemplates();
    loadTokens();
  }, []);

  const loadTemplates = async () => {
    try {
      const response = await fetch('/api/employee-letter-v4/templates');
      if (response.ok) {
        const data = await response.json();
        setTemplates(data);
      }
    } catch (error) {
      console.error('Failed to load templates:', error);
    }
  };

  const loadTokens = async () => {
    try {
      const response = await fetch('/api/hr-tokens');
      if (response.ok) {
        const data = await response.json();
        setTokens(data);
      }
    } catch (error) {
      console.error('Failed to load tokens:', error);
    }
  };

  const getEmployeeTokenValue = (tokenKey: string): string => {
    const keyMap: Record<string, string> = {
      '{{employee.firstName}}': employee.firstName,
      '{{employee.lastName}}': employee.lastName,
      '{{employee.middleName}}': employee.middleName,
      '{{employee.fullName}}': employee.fullName,
      '{{employee.employeeId}}': employee.employeeId,
      '{{employee.domainId}}': employee.domainId,
      '{{employee.email}}': employee.businessEmail,
      '{{employee.jobTitle}}': employee.jobTitle,
      '{{employee.department}}': employee.functionalArea,
      '{{employee.workLocation}}': employee.workLocation,
      '{{employee.supervisor}}': employee.supervisor,
      '{{employee.hireDate}}': employee.effectiveDate,
      '{{employee.status}}': employee.status,
      '{{employee.nationality}}': employee.nationality,
      '{{employee.dateOfBirth}}': employee.dateOfBirth,
      '{{employee.gender}}': employee.gender,
      '{{employee.maritalStatus}}': employee.maritalStatus,
      '{{employee.address}}': `${employee.address.streetNumber}, ${employee.address.city}, ${employee.address.country}`,
      '{{employee.phone}}': employee.contact.mobilePhone,
      '{{employee.personalEmail}}': employee.contact.personalEmail,
      '{{company.name}}': 'iQor',
      '{{company.address}}': '123 Corporate Drive, Austin, TX 78701',
      '{{today.date}}': new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' }),
      '{{today.year}}': new Date().getFullYear().toString(),
    };
    return keyMap[tokenKey] || tokenKey;
  };

  const mergeTokensWithContent = (content: string): string => {
    let merged = content;
    const tokenPatterns = content.match(/\{\{[^}]+\}\}/g) || [];
    tokenPatterns.forEach((token) => {
      const value = getEmployeeTokenValue(token);
      merged = merged.replace(new RegExp(token.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'g'), value);
    });
    return merged;
  };

  const handleLetterTypeChange = async (templateId: string) => {
    setLetterType(templateId);
    if (templateId) {
      try {
        const response = await fetch(`/api/employee-letter-v4/templates/${templateId}`);
        if (response.ok) {
          const template = await response.json();
          const mergedContent = mergeTokensWithContent(template.htmlContent || '');
          setPreviewContent(mergedContent);
        }
      } catch (error) {
        console.error('Failed to load template:', error);
      }
    } else {
      setPreviewContent('');
    }
  };

  const handleAddToken = (token: HRToken | null) => {
    if (token && !selectedTokens.find((t) => t.id === token.id)) {
      setSelectedTokens([...selectedTokens, token]);
    }
  };

  const handleRemoveToken = (tokenId: string) => {
    setSelectedTokens(selectedTokens.filter((t) => t.id !== tokenId));
  };

  const handleGenerate = async () => {
    onClose();
  };

  return (
    <Dialog
      open={open}
      onClose={onClose}
      maxWidth="lg"
      fullWidth
      PaperProps={{
        sx: {
          borderRadius: 'var(--border-radius-8)',
          maxHeight: '90vh',
        },
      }}
    >
      <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', p: '16px 24px', borderBottom: '1px solid var(--grey-200)' }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <Box
            component="span"
            sx={{
              display: 'inline-block',
              width: '20px',
              height: '20px',
              backgroundColor: 'var(--grey-700)',
              mask: `url("${AddEmployeeBorderFilled}") no-repeat center`,
              maskSize: 'contain',
              WebkitMask: `url("${AddEmployeeBorderFilled}") no-repeat center`,
              WebkitMaskSize: 'contain',
              flexShrink: 0,
            }}
          />
          <Typography sx={{ fontFamily: 'var(--font-family)', fontSize: 'var(--font-size-7)', fontWeight: 'var(--font-weight-semi-bold)', color: 'var(--grey-900)' }}>
            Generate Letter
          </Typography>
        </Box>
        <IconButton onClick={onClose} size="small">
          <Box
            component="span"
            sx={{
              display: 'inline-block',
              width: '20px',
              height: '20px',
              backgroundColor: 'var(--grey-500)',
              mask: `url("${CloseBorderFilled}") no-repeat center`,
              maskSize: 'contain',
              WebkitMask: `url("${CloseBorderFilled}") no-repeat center`,
              WebkitMaskSize: 'contain',
              flexShrink: 0,
            }}
          />
        </IconButton>
      </Box>

      <DialogContent sx={{ p: 0 }}>
        <Box sx={{ backgroundColor: 'var(--grey-50)', p: '16px 24px', borderBottom: '1px solid var(--grey-200)' }}>
          <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '24px' }}>
            <Box>
              <Typography sx={{ fontFamily: 'var(--font-family)', fontSize: 'var(--font-size-4)', fontWeight: 'var(--font-weight-semi-bold)', color: 'var(--navy-800)', mb: '4px' }}>
                Employee Name
              </Typography>
              <Typography sx={{ fontFamily: 'var(--font-family)', fontSize: 'var(--font-size-5)', color: 'var(--grey-700)' }}>
                {employee.fullName}
              </Typography>
            </Box>
            <Box>
              <Typography sx={{ fontFamily: 'var(--font-family)', fontSize: 'var(--font-size-4)', fontWeight: 'var(--font-weight-semi-bold)', color: 'var(--navy-800)', mb: '4px' }}>
                Domain ID
              </Typography>
              <Typography sx={{ fontFamily: 'var(--font-family)', fontSize: 'var(--font-size-5)', color: 'var(--blue-600)' }}>
                {employee.domainId}
              </Typography>
            </Box>
            <Box>
              <Typography sx={{ fontFamily: 'var(--font-family)', fontSize: 'var(--font-size-4)', fontWeight: 'var(--font-weight-semi-bold)', color: 'var(--navy-800)', mb: '4px' }}>
                Job Title
              </Typography>
              <Typography sx={{ fontFamily: 'var(--font-family)', fontSize: 'var(--font-size-5)', color: 'var(--grey-700)' }}>
                {employee.jobTitle}
              </Typography>
            </Box>
            <Box>
              <Typography sx={{ fontFamily: 'var(--font-family)', fontSize: 'var(--font-size-4)', fontWeight: 'var(--font-weight-semi-bold)', color: 'var(--navy-800)', mb: '4px' }}>
                Work Location
              </Typography>
              <Typography sx={{ fontFamily: 'var(--font-family)', fontSize: 'var(--font-size-5)', color: 'var(--grey-700)' }}>
                {employee.workLocation}
              </Typography>
            </Box>
          </Box>
        </Box>

        <Box sx={{ p: '24px' }}>
          <Typography sx={{ fontFamily: 'var(--font-family)', fontSize: 'var(--font-size-6)', fontWeight: 'var(--font-weight-semi-bold)', color: 'var(--grey-900)', mb: '16px' }}>
            Letter Generation Details
          </Typography>

          <Box sx={{ mb: '16px' }}>
            <Typography sx={{ fontFamily: 'var(--font-family)', fontSize: 'var(--font-size-4)', fontWeight: 'var(--font-weight-medium)', color: 'var(--grey-700)', mb: '8px' }}>
              Delivery Methods
            </Typography>
            <Box sx={{ display: 'flex', gap: '16px' }}>
              <FormControlLabel
                control={<Checkbox checked={saveToProfile} onChange={(e) => setSaveToProfile(e.target.checked)} size="small" />}
                label={<Typography sx={{ fontFamily: 'var(--font-family)', fontSize: 'var(--font-size-4)', color: 'var(--grey-700)' }}>Save to Employee Profile</Typography>}
              />
              <FormControlLabel
                control={<Checkbox checked={emailEmployee} onChange={(e) => setEmailEmployee(e.target.checked)} size="small" />}
                label={<Typography sx={{ fontFamily: 'var(--font-family)', fontSize: 'var(--font-size-4)', color: 'var(--grey-700)' }}>Email Employee</Typography>}
              />
            </Box>
          </Box>

          <Divider sx={{ my: '16px' }} />

          <Box sx={{ mb: '16px' }}>
            <Typography sx={{ fontFamily: 'var(--font-family)', fontSize: 'var(--font-size-4)', fontWeight: 'var(--font-weight-medium)', color: 'var(--grey-700)', mb: '8px' }}>
              *Document Type
            </Typography>
            <FormControl fullWidth size="small">
              <Select
                value={letterType}
                onChange={(e) => handleLetterTypeChange(e.target.value)}
                displayEmpty
                sx={{
                  fontFamily: 'var(--font-family)',
                  fontSize: 'var(--font-size-5)',
                  '& .MuiSelect-select': { py: '10px' },
                }}
              >
                <MenuItem value="" disabled>
                  <em>Select...</em>
                </MenuItem>
                {templates.map((template) => (
                  <MenuItem key={template.id} value={template.id} sx={{ fontFamily: 'var(--font-family)', fontSize: 'var(--font-size-5)' }}>
                    {template.name}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
          </Box>

          <Box sx={{ mb: '16px' }}>
            <Typography sx={{ fontFamily: 'var(--font-family)', fontSize: 'var(--font-size-4)', fontWeight: 'var(--font-weight-medium)', color: 'var(--grey-700)', mb: '8px' }}>
              Add Additional Tokens
            </Typography>
            <Autocomplete
              options={tokens.filter((t) => !selectedTokens.find((st) => st.id === t.id))}
              getOptionLabel={(option) => option.name}
              onChange={(_, value) => handleAddToken(value)}
              size="small"
              renderInput={(params) => (
                <TextField
                  {...params}
                  placeholder="Search tokens..."
                  sx={{
                    '& .MuiOutlinedInput-root': {
                      fontFamily: 'var(--font-family)',
                      fontSize: 'var(--font-size-5)',
                    },
                  }}
                />
              )}
              renderOption={(props, option) => (
                <Box component="li" {...props} key={option.id}>
                  <Typography sx={{ fontFamily: 'var(--font-family)', fontSize: 'var(--font-size-5)' }}>
                    {option.name} <span style={{ color: 'var(--grey-400)' }}>({option.tokenKey})</span>
                  </Typography>
                </Box>
              )}
            />
            {selectedTokens.length > 0 && (
              <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: '8px', mt: '12px' }}>
                {selectedTokens.map((token) => (
                  <Chip
                    key={token.id}
                    label={token.name}
                    size="small"
                    onDelete={() => handleRemoveToken(token.id)}
                    sx={{ fontFamily: 'var(--font-family)', fontSize: 'var(--font-size-4)' }}
                  />
                ))}
              </Box>
            )}
          </Box>

          {letterType && (
            <>
              <Divider sx={{ my: '16px' }} />
              <Box>
                <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: '12px' }}>
                  <Typography sx={{ fontFamily: 'var(--font-family)', fontSize: 'var(--font-size-5)', fontWeight: 'var(--font-weight-semi-bold)', color: 'var(--grey-900)' }}>
                    Preview (with Employee Data)
                  </Typography>
                  <Button
                    size="small"
                    onClick={() => setShowPreview(true)}
                    sx={{ textTransform: 'none', fontFamily: 'var(--font-family)', fontSize: 'var(--font-size-4)' }}
                  >
                    Show Preview
                  </Button>
                </Box>
              </Box>
            </>
          )}

          {showPreview && previewContent && (
            <PreviewModal
              open={showPreview}
              onClose={() => setShowPreview(false)}
              template={{ id: letterType, name: templates.find(t => t.id === letterType)?.name || 'Letter', htmlContent: previewContent, status: 'Draft' } as V4Template}
              htmlContent={previewContent}
              title={templates.find(t => t.id === letterType)?.name || 'Letter Preview'}
              skipTokenReplacement
            />
          )}
        </Box>

        <Box sx={{ display: 'flex', justifyContent: 'flex-end', gap: '12px', p: '16px 24px', borderTop: '1px solid var(--grey-200)', backgroundColor: 'var(--grey-50)' }}>
          <Button
            variant="outlined"
            onClick={onClose}
            sx={{ textTransform: 'none', fontFamily: 'var(--font-family)', fontSize: 'var(--font-size-5)', borderColor: 'var(--grey-300)', color: 'var(--grey-700)' }}
          >
            Cancel
          </Button>
          <Button
            variant="contained"
            onClick={handleGenerate}
            disabled={!letterType}
            sx={{ textTransform: 'none', fontFamily: 'var(--font-family)', fontSize: 'var(--font-size-5)', borderRadius: 'var(--border-radius-98)', backgroundColor: 'var(--background-primary-main)', color: 'var(--text-softer)', boxShadow: 'none', '&:hover': { backgroundColor: 'var(--background-primary-hard)', boxShadow: 'none' } }}
          >
            Generate Letter
          </Button>
        </Box>
      </DialogContent>
    </Dialog>
  );
}

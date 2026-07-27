app.get('/api/employee-letter-v4/templates', async (req, res) => {
  try {
    const templates = await EmployeeLetterV4Storage.getAll();
    res.json(templates);
  } catch (error) {
    console.error('Error fetching V4 templates:', error);
    res.status(500).json({ error: 'Failed to fetch templates' });
  }
});

app.get('/api/employee-letter-v4/templates/:id', async (req, res) => {
  try {
    const template = await EmployeeLetterV4Storage.getById(req.params.id);
    if (!template) {
      return res.status(404).json({ error: 'Template not found' });
    }
    res.json(template);
  } catch (error) {
    console.error('Error fetching V4 template:', error);
    res.status(500).json({ error: 'Failed to fetch template' });
  }
});

app.post('/api/employee-letter-v4/templates', async (req, res) => {
  try {
    const { name, letterType, letterCategory, geos, status, version, requiresSignature, docxBlob, htmlContent, schema, tokensUsed, connectorsUsed, changelog } = req.body;
    if (!letterCategory || !(LETTER_CATEGORY_VALUES as readonly string[]).includes(letterCategory)) {
      return res.status(400).json({ error: 'Invalid or missing letterCategory' });
    }
    const templateId = `v4_${Date.now()}`;
    const template = await EmployeeLetterV4Storage.create({
      id: templateId,
      name,
      letterType: letterType || 'System Generated',
      letterCategory,
      geos: geos || [],
      status: status || 'Draft',
      version: version || '1',
      requiresSignature: requiresSignature || false,
      docxBlob,
      htmlContent,
      schema: schema || { components: [] },
      tokensUsed: tokensUsed || [],
      connectorsUsed: connectorsUsed || [],
      changelog: changelog || [],
    });
    await TemplateHistoryStorage.logChange(templateId, 'Created', 'maria.gonzalez', undefined, undefined, name);
    res.status(201).json(template);
  } catch (error) {
    console.error('Error creating V4 template:', error);
    res.status(500).json({ error: 'Failed to create template' });
  }
});

app.put('/api/employee-letter-v4/templates/:id', async (req, res) => {
  try {
    const { name, letterType, letterCategory, geos, status, version, requiresSignature, docxBlob, htmlContent, schema, tokensUsed, connectorsUsed, changelog } = req.body;
    if (!letterCategory || !(LETTER_CATEGORY_VALUES as readonly string[]).includes(letterCategory)) {
      return res.status(400).json({ error: 'Invalid or missing letterCategory' });
    }
    console.log('[PUT Template] ID:', req.params.id);
    console.log('[PUT Template] htmlContent length:', htmlContent?.length);
    console.log('[PUT Template] htmlContent sample:', htmlContent?.substring(0, 300));
    
    // Get existing template for history comparison
    const existing = await EmployeeLetterV4Storage.getById(req.params.id);
    
    const updated = await EmployeeLetterV4Storage.update(req.params.id, {
      name,
      letterType,
      letterCategory,
      geos,
      status,
      version,
      requiresSignature,
      docxBlob,
      htmlContent,
      schema,
      tokensUsed,
      connectorsUsed,
      changelog,
    });
    if (!updated) {
      return res.status(404).json({ error: 'Template not found' });
    }
    
    // Build a full snapshot of the new template state so versions can be
    // faithfully restored later (full HTML, schema/components, settings).
    const versionSnapshot = {
      name: updated.name,
      status: updated.status,
      letterType: updated.letterType,
      letterCategory: updated.letterCategory,
      geos: updated.geos,
      states: updated.states,
      requiresSignature: updated.requiresSignature,
      htmlContent: updated.htmlContent,
      schema: updated.schema,
      tokensUsed: updated.tokensUsed,
      connectorsUsed: updated.connectorsUsed,
    };

    // Log history for changed fields with granular details
    if (existing) {
      // If this save is the result of restoring an earlier version, record it
      // explicitly so the audit trail stays accurate.
      const restoredFrom = (req.body as any).restoredFrom;
      if (restoredFrom) {
        await TemplateHistoryStorage.logChange(
          req.params.id, 'Restored', 'carlos.rivera', 'Restore', null,
          { restoredFrom }, versionSnapshot
        );
      }

      const fieldsToTrack = [
        { key: 'name', label: 'Name' },
        { key: 'status', label: 'Status' },
        { key: 'letterType', label: 'Document Type' },
        { key: 'letterCategory', label: 'Letter Type' },
        { key: 'geos', label: 'Countries' },
        { key: 'requiresSignature', label: 'Requires Signature' },
      ];
      
      for (const field of fieldsToTrack) {
        const oldVal = (existing as any)[field.key];
        const newVal = (req.body as any)[field.key];
        const oldStr = JSON.stringify(oldVal);
        const newStr = JSON.stringify(newVal);
        
        if (oldStr !== newStr && newVal !== undefined) {
          await TemplateHistoryStorage.logChange(
            req.params.id, 'Updated', 'carlos.rivera', field.label, oldVal, newVal, versionSnapshot
          );
        }
      }
      
      // Track tokens changes granularly
      const oldTokens = existing.tokensUsed || [];
      const newTokens = tokensUsed || [];
      const addedTokens = newTokens.filter((t: string) => !oldTokens.includes(t));
      const removedTokens = oldTokens.filter((t: string) => !newTokens.includes(t));
      
      if (addedTokens.length > 0) {
        await TemplateHistoryStorage.logChange(
          req.params.id, 'Updated', 'carlos.rivera', 'Tokens Added', null, addedTokens, versionSnapshot
        );
      }
      if (removedTokens.length > 0) {
        await TemplateHistoryStorage.logChange(
          req.params.id, 'Updated', 'carlos.rivera', 'Tokens Removed', removedTokens, null, versionSnapshot
        );
      }
      
      // Track connectors changes granularly
      const oldConnectors = existing.connectorsUsed || [];
      const newConnectors = connectorsUsed || [];
      const addedConnectors = newConnectors.filter((c: string) => !oldConnectors.includes(c));
      const removedConnectors = oldConnectors.filter((c: string) => !newConnectors.includes(c));
      
      if (addedConnectors.length > 0) {
        await TemplateHistoryStorage.logChange(
          req.params.id, 'Updated', 'carlos.rivera', 'Components Added', null, addedConnectors, versionSnapshot
        );
      }
      if (removedConnectors.length > 0) {
        await TemplateHistoryStorage.logChange(
          req.params.id, 'Updated', 'carlos.rivera', 'Components Removed', removedConnectors, null, versionSnapshot
        );
      }
      
      // Track HTML content changes - store full text for diff comparison
      const oldHtml = existing.htmlContent || '';
      const newHtml = htmlContent || '';
      if (oldHtml !== newHtml && htmlContent !== undefined) {
        // Extract text content for comparison (remove HTML tags, preserve structure)
        const extractText = (html: string) => html
          .replace(/<br\s*\/?>/gi, '\n')
          .replace(/<\/p>/gi, '\n\n')
          .replace(/<\/div>/gi, '\n')
          .replace(/<\/li>/gi, '\n')
          .replace(/<[^>]*>/g, '')
          .replace(/&nbsp;/g, ' ')
          .replace(/&amp;/g, '&')
          .replace(/&lt;/g, '<')
          .replace(/&gt;/g, '>')
          .replace(/&quot;/g, '"')
          .replace(/\n{3,}/g, '\n\n')
          .trim();
        const oldText = extractText(oldHtml);
        const newText = extractText(newHtml);
        
        // Create a summary for the list view
        const textLengthDiff = newText.length - oldText.length;
        let summary = '';
        if (textLengthDiff > 50) {
          summary = `Added ~${textLengthDiff} characters`;
        } else if (textLengthDiff < -50) {
          summary = `Removed ~${Math.abs(textLengthDiff)} characters`;
        } else {
          summary = `${newText.length} characters`;
        }
        
        // Store full text content for diff view, plus a full snapshot for restore
        await TemplateHistoryStorage.logChange(
          req.params.id, 'Updated', 'carlos.rivera', 'Content', 
          { fullText: oldText, summary: `${oldText.length} characters` },
          { fullText: newText, summary },
          versionSnapshot
        );
      }
    }
    
    res.json(updated);
  } catch (error) {
    console.error('Error updating V4 template:', error);
    res.status(500).json({ error: 'Failed to update template' });
  }
});

app.delete('/api/employee-letter-v4/templates/:id', async (req, res) => {
  try {
    const existing = await EmployeeLetterV4Storage.getById(req.params.id);
    await EmployeeLetterV4Storage.delete(req.params.id);
    if (existing) {
      await TemplateHistoryStorage.logChange(req.params.id, 'Deleted', 'ana.martinez', undefined, existing.name, undefined);
    }
    res.json({ success: true });
  } catch (error) {
    console.error('Error deleting V4 template:', error);
    res.status(500).json({ error: 'Failed to delete template' });
  }
});

// Template History endpoint
app.get('/api/employee-letter-v4/templates/:id/history', async (req, res) => {
  try {
    const history = await TemplateHistoryStorage.getByTemplateId(req.params.id);
    res.json(history);
app.get('/api/employee-letters/:letterId', async (req, res) => {
  try {
    const letter = await EmployeeGeneratedLetterStorage.getById(req.params.letterId);
    if (!letter) {
      return res.status(404).json({ error: 'Letter not found' });
    }
    res.json(letter);
  } catch (error) {
    console.error('Error fetching letter for signature:', error);
    res.status(500).json({ error: 'Failed to fetch letter' });
  }
});

app.post('/api/employee-letters/:letterId/sign', async (req, res) => {
  try {
    const { signatureData, signerName, finalContent } = req.body;
    const letter = await EmployeeGeneratedLetterStorage.getById(req.params.letterId);
    
    if (!letter) {
      return res.status(404).json({ error: 'Letter not found' });
    }

    const signedAt = new Date();
    const formattedDate = signedAt.toLocaleString('en-US', {
      year: 'numeric', month: 'long', day: 'numeric',
      hour: '2-digit', minute: '2-digit', timeZoneName: 'short',
    });
    
    // Use finalContent if provided (includes user selections), otherwise fall back to stored content
    let contentForPdf = finalContent || letter.mergedContent || letter.htmlContent;
    
    const signatureHtml = `<div style="margin-top: 20px;"><img src="${signatureData}" alt="Signature" style="max-width: 250px; height: auto; margin-bottom: 8px;" /><div style="margin-top: 8px; font-size: 13px; color: #4b5563;"><p style="margin-bottom: 4px;"><strong>Signed by:</strong> ${signerName}</p><p style="margin-bottom: 4px;"><strong>Date:</strong> ${formattedDate}</p></div></div>`;
    
    // Replace signature placeholders in-place with the actual signature
    contentForPdf = replaceSignaturePlaceholder(contentForPdf, signatureHtml);
    
    const pdfContent = generateSignedPdfContent(
      contentForPdf,
      signatureData,
      signerName,
      signedAt
    );

    // Also update mergedContent with the final content (includes selected values)
    const updated = await EmployeeGeneratedLetterStorage.update(req.params.letterId, {
      status: 'signed',
      signatureData,
      signedAt,
      signedByName: signerName,
      pdfContent,
      mergedContent: contentForPdf,
    });
app.get('/api/letter-batches', async (req, res) => {
  try {
    const batches = await LetterBatchStorage.getAll();
    res.json(batches);
  } catch (error) {
    console.error('Error fetching batches:', error);
    res.status(500).json({ error: 'Failed to fetch batches' });
  }
});

// Get single batch with details
app.get('/api/letter-batches/:id', async (req, res) => {
  try {
    const batch = await LetterBatchStorage.getById(req.params.id);
    if (!batch) {
      return res.status(404).json({ error: 'Batch not found' });
    }
    
    // Get letters for this batch
    const letters = await EmployeeGeneratedLetterStorage.getByBatchId(req.params.id);
    
    // Calculate metrics
    const metrics = {
      total: letters.length,
      delivered: letters.length,
      viewed: letters.filter(l => l.viewedAt).length,
      pendingSignature: letters.filter(l => l.signatureRequired && !l.signedAt).length,
      signed: letters.filter(l => l.signedAt).length,
      failed: 0
    };
    
    res.json({ ...batch, letters, metrics });
  } catch (error) {
    console.error('Error fetching batch:', error);
    res.status(500).json({ error: 'Failed to fetch batch' });
  }
});

// Create new batch with bulk send
app.post('/api/letter-batches', async (req, res) => {
  try {
    const { batchName, templateId, filters, channels, signatureDueDate, audienceEmployeeIds } = req.body;
    
    // Get template
    const template = await EmployeeLetterV4Storage.getById(templateId);
    if (!template) {
      return res.status(404).json({ error: 'Template not found' });
    }
    
    if (template.status !== 'Published') {
      return res.status(400).json({ error: 'Template must be published for bulk send' });
    }
    
    // Get filtered employees
    let employees;
    if (audienceEmployeeIds && audienceEmployeeIds.length > 0) {
      employees = (await BulkSendEmployeeStorage.getAll()).filter(e => audienceEmployeeIds.includes(e.employeeId));
    } else {
      employees = await BulkSendEmployeeStorage.getFiltered(filters);
    }
    
    if (employees.length === 0) {
      return res.status(400).json({ error: 'No employees match the selected filters' });
    }
    
    // Create batch
    const batchId = uuidv4();
    const batch = await LetterBatchStorage.create({
      id: batchId,
      batchName,
      templateId,
      templateName: template.name,
      filtersJson: filters,
      audienceCount: employees.length,
      deliveryChannels: channels,
      requiresSignature: template.requiresSignature || false,
      signatureDueDate,
      status: 'In Progress',
      createdBy: 'System'
    });
    
    // Check if template has interactive components that need employee input
    const interactiveTypes = ['dropdown', 'radio', 'checkbox', 'text', 'date', 'textarea'];
    const schemaComponents = template.schema?.components || [];
    const hasInteractiveComponents = schemaComponents.some(
      (comp: any) => interactiveTypes.includes(comp.type)
    );
    
    // Check if template has employee signature component (signature type)
    const hasSignatureComponent = schemaComponents.some(
      (comp: any) => comp.type === 'signature'
    );
    
    // Determine document status based on components:
    // - pending_signature: has signature component
    // - pending_approval: has interactive components but no signature
    // - generated: no workflow needed
    let documentStatus: string;
    if (hasSignatureComponent) {
      documentStatus = 'pending_signature';
    } else if (hasInteractiveComponents || template.requiresSignature) {
      documentStatus = 'pending_approval';
    } else {
      documentStatus = 'generated';
    }
    
    const requiresApproval = documentStatus !== 'generated';
    
    // Generate letters for each employee (batch insert for performance)
    // Merge tokens with employee data for personalized content
    const letters = employees.map(emp => {
      let mergedContent = mergeTokensWithEmployeeData(template.htmlContent || '', emp);

      const sigComps = schemaComponents.filter((c: any) => c.type === 'signatureImage' && c.signatureImageUrl);
      sigComps.forEach((comp: any) => {
        const imgUrl = String(comp.signatureImageUrl);
        if (!imgUrl.startsWith('data:image/')) return;
        const cid = String(comp.id);
        const alt = String(comp.label || 'Signature').replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
        const replacement = '<span data-component-id="' + cid + '" data-component-type="signatureImage" style="display: inline-block;"><img src="' + imgUrl + '" alt="' + alt + '" style="max-height: 60px; max-width: 200px; display: block;" /></span>';
        const marker = 'data-component-id="' + cid + '"';
        const idx = mergedContent.indexOf(marker);
        if (idx === -1) return;
        const spanStart = mergedContent.lastIndexOf('<span', idx);
        if (spanStart === -1) return;
        let depth = 0;
        let pos = spanStart;
        let endPos = -1;
        while (pos < mergedContent.length) {
          if (mergedContent.substring(pos, pos + 5) === '<span') {
            depth++;
            pos += 5;
          } else if (mergedContent.substring(pos, pos + 7) === '</span>') {
            depth--;
            if (depth === 0) {
              endPos = pos + 7;
              break;
            }
            pos += 7;
          } else {
            pos++;
          }
        }
        if (endPos > spanStart) {
          mergedContent = mergedContent.substring(0, spanStart) + replacement + mergedContent.substring(endPos);
        }
      });

      return {
        id: uuidv4(),
        employeeId: emp.employeeId,
        templateId,
        templateName: template.name,
        letterName: `${template.name} - ${emp.name}`,
        htmlContent: template.htmlContent || '',
        mergedContent,
        generatedBy: 'Bulk Send',
        status: documentStatus,
        signatureRequired: hasSignatureComponent,
        batchId,
        deliveryChannels: channels,
      };
    });
    
    await EmployeeGeneratedLetterStorage.createMany(letters);
    
    // Create notifications for each employee (batch insert for performance)
    const notificationsList = employees.flatMap(emp => {
      const letterId = letters.find(l => l.employeeId === emp.employeeId)?.id;
      return channels.map((channel: string) => ({
        id: uuidv4(),
        employeeId: emp.employeeId,
        letterId,
        batchId,
        source: channel,
        title: `Employee Letter: ${template.name}`,
        subtitle: requiresApproval ? 'Action Required' : undefined,
        isRead: false,
      }));
    });
    
    await NotificationStorage.createMany(notificationsList);
    
    const updatedBatch = await LetterBatchStorage.update(batchId, {
      status: 'Processed',
      deliveredCount: employees.length,
    });
    
    res.json(updatedBatch);
  } catch (error) {
    console.error('Error creating batch:', error);
    res.status(500).json({ error: 'Failed to create batch' });
  }
});

// Cancel batch
app.put('/api/letter-batches/:id/cancel', async (req, res) => {
  try {
    const batch = await LetterBatchStorage.getById(req.params.id);
    if (!batch) {
      return res.status(404).json({ error: 'Batch not found' });
    }
    
    const updated = await LetterBatchStorage.update(req.params.id, { status: 'Cancelled' });
    res.json(updated);
  } catch (error) {
    console.error('Error cancelling batch:', error);
    res.status(500).json({ error: 'Failed to cancel batch' });
  }
});

// Duplicate batch (creates new wizard pre-filled)
app.post('/api/letter-batches/:id/duplicate', async (req, res) => {
  try {
    const batch = await LetterBatchStorage.getById(req.params.id);
    if (!batch) {
      return res.status(404).json({ error: 'Batch not found' });
    }
    
    res.json({
      templateId: batch.templateId,
      templateName: batch.templateName,
      filters: batch.filtersJson,
      channels: batch.deliveryChannels,
      signatureDueDate: batch.signatureDueDate,
    });
  } catch (error) {
    console.error('Error duplicating batch:', error);
    res.status(500).json({ error: 'Failed to duplicate batch' });
  }
});

// Get bulk send employees with optional filters
app.get('/api/bulk-send/employees', async (req, res) => {
  try {
    const { geos, profitCenters, functionalAreas, costCenters, workLocations, verticals, jobGrades, jobTitles, laborCategories, employeeClasses, domainIds } = req.query;
    
    const filters = {
      geos: geos ? (geos as string).split(',') : undefined,
      profitCenters: profitCenters ? (profitCenters as string).split(',') : undefined,
      functionalAreas: functionalAreas ? (functionalAreas as string).split(',') : undefined,
      costCenters: costCenters ? (costCenters as string).split(',') : undefined,
      workLocations: workLocations ? (workLocations as string).split(',') : undefined,
      verticals: verticals ? (verticals as string).split(',') : undefined,
      jobGrades: jobGrades ? (jobGrades as string).split(',') : undefined,
      jobTitles: jobTitles ? (jobTitles as string).split(',') : undefined,
      laborCategories: laborCategories ? (laborCategories as string).split(',') : undefined,
      employeeClasses: employeeClasses ? (employeeClasses as string).split(',') : undefined,
      domainIds: domainIds ? (domainIds as string).split(',') : undefined,
    };
    
    const employees = await BulkSendEmployeeStorage.getFiltered(filters);
    res.json(employees);
  } catch (error) {
    console.error('Error fetching employees:', error);
    res.status(500).json({ error: 'Failed to fetch employees' });
  }
});

// Get distinct filter values for dropdowns
app.get('/api/bulk-send/filter-options', async (req, res) => {
  try {
    const options = await BulkSendEmployeeStorage.getDistinctValues();
    res.json(options);
  } catch (error) {
    console.error('Error fetching filter options:', error);
    res.status(500).json({ error: 'Failed to fetch filter options' });
  }
});

// Get directional cascading filter options. Accepts an ORDERED list of selected
// filters (parent first); returns one option array per row, each computed from the
// intersection of the preceding rows' selections only.
app.post('/api/bulk-send/cascade-options', async (req, res) => {
  try {
    const rawRows = Array.isArray(req.body?.rows) ? req.body.rows : [];
    const orderedFilters = rawRows.map((r: any) => ({
      field: String(r?.field || ''),
      values: Array.isArray(r?.values) ? r.values.map((v: any) => String(v)) : [],
    }));

    const options = await BulkSendEmployeeStorage.getCascadeOptions(orderedFilters);
    res.json({ options });
  } catch (error) {
    console.error('Error fetching cascade options:', error);
    res.status(500).json({ error: 'Failed to fetch cascade options' });
  }
});

// Get notifications for an employee
// Get notifications - supports both query param and path param patterns
app.get('/api/notifications', async (req, res) => {
  try {
app.put('/api/employee-letters/:id/view', async (req, res) => {
  try {
    const updated = await EmployeeGeneratedLetterStorage.update(req.params.id, {
      viewedAt: new Date()
    });
    
    // Update batch counts if this letter belongs to a batch
    if (updated?.batchId) {
      await LetterBatchStorage.updateCounts(updated.batchId);
    }
    
    res.json(updated);
  } catch (error) {
    console.error('Error marking letter as viewed:', error);
    res.status(500).json({ error: 'Failed to mark letter as viewed' });
  }
});

// Download letter as PDF (only if signed)
app.get('/api/employee-letters/:id/download/pdf', async (req, res) => {
  try {
    const letter = await EmployeeGeneratedLetterStorage.getById(req.params.id);
    
    if (!letter) {
      return res.status(404).json({ error: 'Letter not found' });
    }
    
    if (!letter.signedAt) {
      return res.status(403).json({ error: 'Letter must be signed before download' });
    }
    
    // Use pdfContent (which includes signature and merged tokens) if available
    const contentToUse = letter.pdfContent || letter.mergedContent || letter.htmlContent || '';
    
    // Return HTML with PDF generation script (client-side PDF generation)
    const htmlPage = `
      <!DOCTYPE html>
      <html>
      <head>
        <title>${letter.letterName || 'Employee Letter'}</title>
        <script src="https://cdnjs.cloudflare.com/ajax/libs/html2pdf.js/0.10.1/html2pdf.bundle.min.js"></script>
        <style>
          body { font-family: Arial, sans-serif; margin: 40px auto; }
          [data-component-type="signatureImage"] { background: transparent !important; border: none !important; padding: 0 !important; }
        </style>
      </head>
      <body>
        <div id="content">
          ${contentToUse}
        </div>
        <script>
          const element = document.getElementById('content');
          const opt = {
            margin: 15,
            filename: '${(letter.letterName || 'Employee_Letter').replace(/[^a-zA-Z0-9]/g, '_')}.pdf',
            image: { type: 'jpeg', quality: 0.98 },
            html2canvas: { scale: 2 },
            jsPDF: { unit: 'mm', format: 'letter', orientation: 'portrait' }
          };
          html2pdf().set(opt).from(element).save().then(() => {
            setTimeout(() => window.close(), 1000);
          });
        </script>
      </body>
      </html>
    `;
    
    res.setHeader('Content-Type', 'text/html');
    res.send(htmlPage);
  } catch (error) {
    console.error('Error downloading PDF:', error);
    res.status(500).json({ error: 'Failed to download PDF' });
  }
});

// Download letter as HTML (only if signed)
app.get('/api/employee-letters/:id/download/html', async (req, res) => {
  try {
    const letter = await EmployeeGeneratedLetterStorage.getById(req.params.id);
    
    if (!letter) {
      return res.status(404).json({ error: 'Letter not found' });
    }
    
    if (!letter.signedAt) {
      return res.status(403).json({ error: 'Letter must be signed before download' });
    }
    
    const htmlContent = `
      <!DOCTYPE html>
      <html>
      <head>
        <title>${letter.letterName || 'Employee Letter'}</title>
        <style>
          body { font-family: Arial, sans-serif; margin: 40px auto; }
          .signature-section { margin-top: 40px; padding: 20px; border-top: 1px solid #ccc; background: #f9f9f9; }
          .signature-info { color: #666; font-size: 14px; }
        </style>
      </head>
      <body>
        ${letter.mergedContent || letter.htmlContent || ''}
        <div class="signature-section">
          <h3>Digital Signature</h3>
          <p class="signature-info"><strong>Signed by:</strong> ${letter.signedByName || 'Employee'}</p>
          <p class="signature-info"><strong>Date:</strong> ${new Date(letter.signedAt).toLocaleString()}</p>
          ${letter.signatureData ? `<p><img src="${letter.signatureData}" alt="Signature" style="max-width: 300px; max-height: 100px; border: 1px solid #ddd; padding: 10px;" /></p>` : ''}
        </div>
      </body>
      </html>
    `;
    
    const filename = (letter.letterName || 'Employee_Letter').replace(/[^a-zA-Z0-9]/g, '_') + '.html';
    res.setHeader('Content-Type', 'text/html');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    res.send(htmlContent);
  } catch (error) {
    console.error('Error downloading HTML:', error);
    res.status(500).json({ error: 'Failed to download HTML' });
  }
});

// Revoke a letter (only if not signed)
app.put('/api/employee-letters/:id/revoke', async (req, res) => {
  try {
    const letter = await EmployeeGeneratedLetterStorage.getById(req.params.id);
    if (!letter) {
      return res.status(404).json({ error: 'Letter not found' });
    }
    
    if (letter.signedAt) {
      return res.status(400).json({ error: 'Cannot revoke a signed letter' });
    }
    
    const updated = await EmployeeGeneratedLetterStorage.update(req.params.id, {
      status: 'revoked'
    });
    
    res.json(updated);
  } catch (error) {
    console.error('Error revoking letter:', error);
    res.status(500).json({ error: 'Failed to revoke letter' });
  }
});

// Resend notification for a letter
app.post('/api/employee-letters/:id/resend-notification', async (req, res) => {
  try {
    const letter = await EmployeeGeneratedLetterStorage.getById(req.params.id);
    if (!letter) {
      return res.status(404).json({ error: 'Letter not found' });
    }
    
    const notification = await NotificationStorage.create({
      id: uuidv4(),
      employeeId: letter.employeeId,
      letterId: letter.id,
      batchId: letter.batchId,
      source: 'EngageHR',
      title: `Reminder: ${letter.templateName}`,
      subtitle: letter.signatureRequired ? 'Signature Required' : undefined,
      isRead: false,
    });
    
    res.json(notification);
  } catch (error) {
    console.error('Error resending notification:', error);
    res.status(500).json({ error: 'Failed to resend notification' });
  }
});

// Sign letter and create signature event (enhanced endpoint)
app.post('/api/employee-letters/:id/sign-bulk', async (req, res) => {
  try {
    const { signerName, signatureData } = req.body;
    const letter = await EmployeeGeneratedLetterStorage.getById(req.params.id);
    
    if (!letter) {
      return res.status(404).json({ error: 'Letter not found' });
    }
    
    const signedAt = new Date();
    
    // Update letter
    const updated = await EmployeeGeneratedLetterStorage.update(req.params.id, {
      status: 'signed',
      signedAt,
      signedByName: signerName,
      signatureData,
    });
    
    // Create signature event for audit
    await SignatureEventStorage.create({
      id: uuidv4(),
      letterId: letter.id,
      employeeId: letter.employeeId,
      signedName: signerName,
      method: 'typed',
      signedAt,
    });
    
    // Update batch counts
    if (letter.batchId) {
      await LetterBatchStorage.updateCounts(letter.batchId);
    }
    
    res.json(updated);
  } catch (error) {
    console.error('Error signing letter:', error);
    res.status(500).json({ error: 'Failed to sign letter' });
  }
});

// Get individual employee letter
app.get('/api/employee-generated-letters/:id', async (req, res) => {
  try {
    const letter = await EmployeeGeneratedLetterStorage.getById(req.params.id);
    if (!letter) {
      return res.status(404).json({ error: 'Letter not found' });
    }
    
    // Merge tokens on the fly if there are unmerged tokens in the content
    const contentToCheck = letter.mergedContent || letter.htmlContent || '';
    const hasUnmergedTokens = /\{\{[A-Z_]+\}\}/i.test(contentToCheck);
    
    let resultLetter = { ...letter };
    
    if (hasUnmergedTokens && letter.employeeId) {
      // Fetch employee data to merge tokens
app.put('/api/employee-generated-letters/:id/sign', async (req, res) => {
  try {
    const { signature, signatureData, formValues } = req.body;
    const letter = await EmployeeGeneratedLetterStorage.getById(req.params.id);
    
    if (!letter) {
      return res.status(404).json({ error: 'Letter not found' });
    }
    
    if (letter.status === 'signed') {
      return res.status(400).json({ error: 'Letter already signed' });
    }
    
    if (letter.status === 'revoked') {
      return res.status(400).json({ error: 'Cannot sign revoked letter' });
    }
    
    // Load the template to get component metadata (labels, options)
    let templateComponents: any[] = [];
    if (letter.templateId) {
      const template = await EmployeeLetterV4Storage.getById(letter.templateId);
      if (template?.schema?.components) {
        templateComponents = template.schema.components;
      }
    }
    
    // Create a map of component ID to component data
    const componentMap = new Map<string, any>();
    templateComponents.forEach((comp: any) => componentMap.set(comp.id, comp));
    
    const signedAt = new Date();
    
    // Process the HTML content to replace component placeholders with actual values
    let pdfContent = letter.mergedContent || letter.htmlContent || '';
    
    // Replace signature placeholder with actual signature image
    if (signatureData) {
      const signatureReplacementHtml = `<div style="margin: 10px 0;">
          <img src="${signatureData}" alt="Signature" style="max-width: 300px; max-height: 100px; display: block;" />
          <div style="font-size: 12px; color: #666; margin-top: 4px;">Signed by: ${signature} on ${signedAt.toLocaleDateString()}</div>
        </div>`;
      
      pdfContent = pdfContent.replace(
        /<div[^>]*data-component-type="signature"[^>]*>[\s\S]*?<\/div>/gi,
        signatureReplacementHtml
      );
      pdfContent = pdfContent.replace(
        /<span[^>]*data-component-type="signature"[^>]*>[\s\S]*?<\/span>/gi,
        signatureReplacementHtml
      );
      pdfContent = pdfContent.replace(
        /<div[^>]*style="[^"]*border:\s*2px\s*dashed[^"]*"[^>]*>[\s\S]*?Employee Signature[\s\S]*?<\/div>/gi,
        signatureReplacementHtml
      );
      pdfContent = pdfContent.replace(
        /<div[^>]*style="[^"]*border:\s*2px\s*dashed[^"]*"[^>]*>[\s\S]*?Click here to sign[\s\S]*?<\/div>/gi,
        signatureReplacementHtml
      );
      pdfContent = pdfContent.replace(
        /<span[^>]*style="[^"]*border:\s*2px\s*dashed[^"]*"[^>]*>[\s\S]*?Employee Signature[\s\S]*?<\/span>/gi,
        signatureReplacementHtml
      );
      pdfContent = pdfContent.replace(
        /<span[^>]*style="[^"]*border:\s*2px\s*dashed[^"]*"[^>]*>[\s\S]*?Click here to sign[\s\S]*?<\/span>/gi,
        signatureReplacementHtml
      );
      pdfContent = pdfContent.replace(/\[Signature Required\]/gi, 
        `<img src="${signatureData}" alt="Signature" style="max-width: 300px; max-height: 100px;" />`
      );
    }
    
    // Replace form component values (dropdowns, checkboxes, text inputs, etc.)
    if (formValues && typeof formValues === 'object') {
      for (const [componentId, value] of Object.entries(formValues)) {
        pdfContent = replaceComponentElement(
          pdfContent,
          componentId,
          'dropdown',
          `<span style="font-weight: 500;">${value}</span>`,
        );

        pdfContent = replaceComponentElement(
          pdfContent,
          componentId,
          'text',
          `<span>${value}</span>`,
        );

        pdfContent = replaceComponentElement(
          pdfContent,
          componentId,
          'textarea',
          `<span>${value}</span>`,
        );

        const radioComponent = componentMap.get(componentId);
        let radioHtml = '';
        if (radioComponent && radioComponent.options && radioComponent.options.length > 0) {
          const radioOptionsHtml = radioComponent.options.map((opt: any) => {
            const isSelected = String(value) === opt.label || String(value) === opt.value;
            const bullet = isSelected ? '●' : '○';
            return `<span style="margin-right: 16px;">${bullet} ${opt.label}</span>`;
          }).join('');
          radioHtml = `<span style="display: inline-block;">${radioOptionsHtml}</span>`;
        } else {
          radioHtml = `<span style="font-weight: 500;">${value}</span>`;
        }
        pdfContent = replaceComponentElement(
          pdfContent,
          componentId,
          'radio',
          radioHtml,
        );

        const checkboxComponent = componentMap.get(componentId);
        const selectedValues = Array.isArray(value) ? value : [String(value)];

        let checkboxHtml = '';
        if (checkboxComponent) {
          const options = checkboxComponent.options || [{ label: 'Yes', value: 'yes' }, { label: 'No', value: 'no' }];

          const optionsHtml = options.map((opt: any) => {
            const isChecked = selectedValues.includes(opt.label) || selectedValues.includes(opt.value);
            const checkmark = isChecked ? '☑' : '☐';
            return `<span style="margin-right: 16px;">${checkmark} ${opt.label}</span>`;
          }).join('');

          checkboxHtml = `<span style="display: inline-block;">${optionsHtml}</span>`;
        } else {
          const checkboxValue = selectedValues.join(', ');
          checkboxHtml = `<span style="font-weight: 500;">${checkboxValue}</span>`;
        }

        pdfContent = replaceComponentElement(
          pdfContent,
          componentId,
          'checkbox',
          checkboxHtml,
        );

        pdfContent = replaceComponentElement(
          pdfContent,
          componentId,
          'date',
          `<span>${value}</span>`,
        );
      }
    }
    
    // Also replace generic placeholder patterns like [Dropdown: Label]
    pdfContent = pdfContent.replace(/\[Dropdown:\s*[^\]]+\]/gi, (match) => {
      return '<span style="color: #666; font-style: italic;">[No selection]</span>';
    });
    
    const updated = await EmployeeGeneratedLetterStorage.update(req.params.id, {
      status: 'signed',
      signedAt,
      signedByName: signature,
      signatureData: signatureData || signature,
      pdfContent: pdfContent,
    });
    
    await SignatureEventStorage.create({
      id: uuidv4(),
      letterId: letter.id,
      employeeId: letter.employeeId,
      signedName: signature,
      method: signatureData ? 'drawn' : 'typed',
      signedAt,
    });
    
    if (letter.batchId) {
      await LetterBatchStorage.updateCounts(letter.batchId);
    }
    
    res.json(updated);
  } catch (error) {
    console.error('Error signing letter:', error);
    res.status(500).json({ error: 'Failed to sign letter' });
  }
});

// Approve letter (for letters with interactive components but no signature requirement)
app.put('/api/employee-generated-letters/:id/approve', async (req, res) => {
  try {
    const { formValues } = req.body;
    const letter = await EmployeeGeneratedLetterStorage.getById(req.params.id);
    
    if (!letter) {
      return res.status(404).json({ error: 'Letter not found' });
    }
    
    if (letter.status === 'approved' || letter.status === 'signed') {
      return res.status(400).json({ error: 'Letter already completed' });
    }
    
    if (letter.status === 'revoked') {
      return res.status(400).json({ error: 'Cannot approve revoked letter' });
    }
    
    // Load the template to get component metadata (labels, options)
    let templateComponents: any[] = [];
    if (letter.templateId) {
app.get('/api/employee-portal/approvals/:employeeId', async (req, res) => {
  try {
    const { employeeId } = req.params;
    
    // Get all letters for this employee that were sent via bulk send
    const letters = await EmployeeGeneratedLetterStorage.getByEmployeeId(employeeId);
    
    // Get employee info
    const employees = await BulkSendEmployeeStorage.getAll();
    const employee = employees.find((e: any) => e.employeeId === employeeId);
    const employeeName = employee?.name || 'Employee';
    
    // Transform letters to approval format - only signature-required documents
    const approvals = letters
      .filter((letter: any) => letter.batchId && letter.signatureRequired === true) // Only bulk send letters that require signature
      .map((letter: any) => {
        const isSigned = letter.signedAt !== null;
        
        return {
          id: letter.id,
          initiated: letter.createdAt,
          received: letter.createdAt,
          effective: letter.createdAt,
          initiatedBy: 'HR Department',
          approver: employeeName,
          requestType: 'Document Signature',
          appStatus: isSigned ? 'Approved' : 'Pending',
          wfStatus: isSigned ? 'Completed' : 'Awaiting Signature',
          actionDt: letter.signedAt || null,
          description: letter.letterName || letter.templateName || 'Employee Letter',
          letterId: letter.id,
          signatureRequired: true,
        };
      })
      .sort((a: any, b: any) => new Date(b.initiated).getTime() - new Date(a.initiated).getTime());
    
    res.json(approvals);
  } catch (error) {

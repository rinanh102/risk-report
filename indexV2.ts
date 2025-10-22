// NOTE: to run the file
// navigate to riskReportCode folder
// run: esr index.ts


import * as pdfUtil from 'pdf-to-text';
import * as fs from 'fs';


var folders = ['Forklift'];



//Omit option to extract all text from the pdf file
let riskReportRows : string[][]= [];

  riskReportRows.push(['Filename','Type', 'Make', 'Model', 'Asset Number','Serial Number / Chassis / VIN','Date', 'Owner', 'WULP', 'Hazard Title', 'Prelim Risk Rating', 'Residual Risk Rating', 'Risk Treatments Title', 'Risk Treatments Description', 'References']);
for (const folder of folders) {
  const dir_path = './riskReportPdf/' + folder + '/';  
  var files = fs.readdirSync(dir_path);
  
    for (const file of files ) {
    console.log('file: ',file);
    // remove extension from filename
    const filename = folder + ' - ' +file.replace('.pdf','');
    const pdf_path = dir_path + file;
    pdfUtil.pdfToText(pdf_path, async function (err: any, data: string) {
      if (err) throw err;

  
   // write to text file
    fs.writeFileSync(`output.txt`, data);

    // SERIAL NUMBER
      const equipmentData = data.matchAll(
        /TYPE\s+([^\s].*?)\s+Report Number.*?\nMAKE\s+([^\s].*?)\s+Date\s+([^\s].*?)\nMODEL\s+([^\s].*?)\s+Created By.*?\nASSET NUMBER\s+([^\s].*?)\s+Assessor.*?\nSERIAL NUMBER\s+([^\s].*?)\s+Assist\. Assessor/gm
      )

      // CHASSIS / VIN
    //    const equipmentData = data.matchAll(
    //     /TYPE\s+([^\s].*?)\s+Report Number.*?\nMAKE\s+([^\s].*?)\s+Date\s+([^\s].*?)\nMODEL\s+([^\s].*?)\s+Created By.*?\nASSET NUMBER\s+([^\s].*?)\s+Assessor.*?\nCHASSIS \/ VIN\s+([^\s].*?)\s+Assist\. Assessor/gm
    //   )

    // REGISTRATION
    // const equipmentData = data.matchAll(
    //     /TYPE\s+([^\s].*?)\s+Report Number.*?\nMAKE\s+([^\s].*?)\s+Date\s+([^\s].*?)\nMODEL\s+([^\s].*?)\s+Created By.*?\nASSET NUMBER\s+([^\s].*?)\s+Assessor.*?\nREGISTRATION\s+([^\s].*?)\s+Assist\. Assessor/gm
    //   )

    // Fallback pattern for header format
const headerEquipmentData = data.matchAll(
  /Make\s+([^\s].*?)\s+Asset Number\s+([^\s].*?)\s+Page.*?\n.*?Model\s+([^\s].*?)\s+Assessed By.*?\n.*?Type\s+([^\s].*?)\s+Date\s+([^\s].*?)$/gm
)


      // Also try to get Owner from the initial section
      const ownerMatch = data.match(/Owner\s+([^\n\r]+)/);
      const extractedOwner = ownerMatch ? ownerMatch[1].trim() : '';

      // WULP doesn't appear to be in this document format, but let's try to find it
      const wulpMatch = data.match(/WULP\s+([^\n\r]+)/);
      const extractedWulp = wulpMatch ? wulpMatch[1].trim() : '';

      let type: string = ''
      let make: string = ''
      let model: string = ''
      let assetNumber: string = ''
      let serialNumber: string = ''
      let date: string = ''
      let owner: string = extractedOwner;
      let wulp: string = extractedWulp;
      let chassiss: string = '';
      let registration: string = '';

      // Try primary pattern first
        let foundMatch = false;
      for (const match of equipmentData) {
        type = match[1].trim();           // "Tamper - Attachment"
        make = match[2].trim();           // "Melrose Mobile Hydraulics"  
        date = match[3].trim();           // "22-Jul-2024"
        model = match[4].trim();          // "MVH-4"
        assetNumber = match[5].trim();    // "TJ076"
        serialNumber = match[6].trim();   // "284"
        
        console.log({ type, make, model, assetNumber, serialNumber, date, owner, wulp });
        if (type && make && model && date) {
            foundMatch = true;
        }
        break;
      }

      // If primary pattern didn't match, try header pattern
        if (!foundMatch) {
            for (const match of headerEquipmentData) {
                make = match[1].trim();         // "Harry Bilt"
                assetNumber = match[2].trim();  // "RTX105"
                model = match[3].trim();        // "Rail Threader"
                type = match[4].trim();         // "Rail Threader - Attachment"
                date = match[5].trim();         // "17-Jun-2025"
                serialNumber = '';              // Not available in header format
                
                console.log('Header pattern match:', { type, make, model, assetNumber, serialNumber, date, owner, wulp });
                foundMatch = true;
                break;
            }
        }
        if (!foundMatch) {
            console.log('No equipment data found in either format');
        }
    
      const searchResults = data.matchAll(
        /^\s*([A-Z, ]+(?:, [A-Z]+)*)\s*(\b(?:CRITICAL|HIGH|MEDIUM|LOW)\b[\W\w]+?)\n[\W]+?Risk (?:Treatment in Place|Treatment Required):([\W\w]+?)\n([\W\w]+?)References:([\W\w]+?)\n/gim
      );
    //References:([\W\w]+?)
    
    for (const match of searchResults) {
    //   console.log('match 1: ',match[1].trim());
    //   console.log('match 2: ',match[2].trim());
    //   console.log('match 3: ',match[3].trim());
    //   console.log('match 4: ',match[4]);
    //   console.log('match 5: ',match[5]);
      let prelim = match[2].trim().split('  ')[0];
      let residual = match[2].trim().replace(prelim,'').trim().split('  ')[0];
      // Clean up residual - remove newlines and extra spaces
        residual = residual.replace(/\n/g, '').replace(/\s+/g, ' ').trim();
     

      let hazardTitle = match[1].trim();

       // Handle Category Headers
        const CategoryHeaders = ['DELIVERY', 'OPERATION', 'DESIGN COMPLIANCE', 'MAINTENANCE', 'COMMISSIONING', 'INFORMATION', 'STORAGE']
        if (CategoryHeaders.includes(hazardTitle) ) { 
            // Check if match[2] contains a date format (dd-mmm-dd)
            const datePattern = /\d{2}-[A-Za-z]{3}-\d{2}/;
            if (datePattern.test(match[2])) {
               
                hazardTitle = match[2].trim().replace(prelim,'').replace(residual,'').trim().split('\n')[1]?.trim() || '' ;
                console.log('Adjusted Hazard Title (with date): ', match[2].trim().replace(prelim,'').replace(residual,'').trim().split('\n'));
            } else {
                hazardTitle = match[2].trim().replace(prelim,'').replace(residual,'').trim().split('  ')[0];
            }
        }
      let riskTreatmentsTitle = match[3].trim();
      if (riskTreatmentsTitle.includes('Plant Modification')) {
        riskTreatmentsTitle = 'Plant Modification';
      } else if (riskTreatmentsTitle.includes('SWMS Load Restraint')) {
        riskTreatmentsTitle = 'SWMS Load Restraint';
      }
      let description = match[4];
      let references = match[5];
      const innerReferences = match[5]
      let innerrows :string[][] = []


      // Handle the Plant Security Risk
      if (riskTreatmentsTitle.includes('Plant Security')) {
        hazardTitle = 'INCORRECT OPERATION';
        prelim = 'HIGH 22';
        residual = 'MEDIUM 15';
      }
    
      // Handle the Risk that misses References 
        if (description.includes('Risk Treatments in Place:') || description.includes('Risk Treatment Required:')) {
          // cut the description untill all uppercase
    
    
              if (description.includes('The plant is in original condition.')){
                description = 'The plant is in original condition.\n';
                references = '';
                const theRestDescription = match[4].replace('The plant is in original condition.','').trim();
                // console.log('theRestDescription: ',theRestDescription);
                const subHazards = theRestDescription.matchAll(
                  /^([A-Z, ]+)(\b(?:CRITICAL|HIGH|MEDIUM|LOW)\b[\W\w]+?)\n[\W]+?Risk Treatments in Place:([\W\w]+?)\n([\W\w]+)/gim
                  // /([\W\w]+?)\nRisk Treatments in Place:([\W\w]+?)\n([\W\w]+)/gim
    
                )
                
                for (const innermatch of subHazards) { 
                  // console.log('match 1: ',innermatch[1].trim());
                  // console.log('match 2: ',innermatch[2].trim());
                  // console.log('match 3: ',innermatch[3].trim());
                  // console.log('match 4: ',innermatch[4]);
                  const innerprelim = innermatch[2].trim().split('  ')[0];
                  const innerresidual = innermatch[2].trim().replace(innerprelim,'').trim();
    
                  const innerDescription = `"${innermatch[4].trim().replace(/"/g,'""')}"`
                  // loop then compare the registration number with plantID.csv
                  // let plantID = '';
                  // for (const plantIDrow of plantIDrows) {
                  //   const plantIDrowArray = plantIDrow.split(',');
                  //   console.log('plantIDrowArray: ',plantIDrowArray)
                  //   if(plantIDrowArray[2] === registration.replace(/[^\w]/gi, '').toLowerCase()) {
                  //     plantID = plantIDrowArray[0].trim();
                  //     console.log('plantID: ',plantID);
                  //   }
                  // }
                  // insert row
                  const row = [type, make, model, chassiss, registration, owner, wulp, innermatch[1].trim(), innerprelim, innerresidual, innermatch[3].trim(), innerDescription, innerReferences];
                  innerrows.push(row);
                }
              } 
    
    
              else if (description.includes('Regular checks for structural damage must be undertaken.')){
                description =  '             Regular checks for structural damage must be undertaken. Look for cracks in frames/chassis (current or repaired), bends or damage to structural\n' +
                '             components, etc.\n' ;
                references = '';
                const theRestDescription = match[4].replace(description, '').trim();
                // console.log('theRestDescription: ',theRestDescription);
                const subHazards1 = theRestDescription.matchAll(
                  /^([A-Z, ]+)(\b(?:CRITICAL|HIGH|MEDIUM|LOW)\b[\W\w]+?)\n[\W]+?Risk Treatments in Place:([\W\w]+?)\n([\W\w]+plant is in operation.)/gim
                )
                for (const innermatch of subHazards1) {
                
                  const innerprelim = innermatch[2].trim().split('  ')[0];
                  const innerresidual = innermatch[2].trim().replace(innerprelim,'').trim();
                  const innerReferences1 = ''
                  const innerDescription = `"${innermatch[4].trim().replace(/"/g,'""')}"`
                  
    
                  // insert row
                  const row = [type, make, model, chassiss, registration, owner, wulp, innermatch[1].trim(), innerprelim, innerresidual, innermatch[3].trim(), innerDescription, innerReferences1];
                  innerrows.push(row);
                }
    
                const subHazards2 = theRestDescription.matchAll(
                  /^(INCORRECT OPERATION)([\W\w]+?)\nRisk Treatments in Place:([\W\w]+?)\n([\W\w]+)/gim
                )
                for (const innermatch of subHazards2) {
                  
                  const innerprelim = innermatch[2].trim().split('  ')[0];
                  const innerresidual = innermatch[2].trim().replace(innerprelim,'').trim();
                const innerDescription = `"${innermatch[4].trim().replace(/"/g,'""')}"`
                 
                  // insert row
                  const row = [type, make, model, chassiss, registration, owner, wulp, innermatch[1].trim(), innerprelim, innerresidual, innermatch[3].trim(), innerDescription, innerReferences];
                  innerrows.push(row);
                }
    
              } 
    
    
              else if (description.includes('This item of plant is fitted with an approved and maintained fire extinguisher.')) {
                // console.log('description: ',description);
                description = `This item of plant is fitted with an approved and maintained fire extinguisher. Fire extinguisher(s) must be present and fully functional at all times.
                They must be readily accessible to the operator. Regular inspections must also be carried out in accordance with the manufacturer’s requirements
                and AS 1851 – 1995`;
                references = '';
                const theRestDescription = match[4].replace(description,'').trim();
                // console.log('theRestDescription: ',theRestDescription);
                const subHazards = theRestDescription.matchAll(
                  /^([A-Z, ]+)(\b(?:CRITICAL|HIGH|MEDIUM|LOW)\b[\W\w]+?)\n[\W]+?Risk Treatments in Place:([\W\w]+?)\n([\W\w]+)/gim
                )
                
                for (const innermatch of subHazards) {
                  
                  const innerprelim = innermatch[2].trim().split('  ')[0];
                  const innerresidual = innermatch[2].trim().replace(innerprelim,'').trim();
                  const innerDescription = `"${innermatch[4].trim().replace(/"/g,'""')}"`
                  
                  // insert row
                  const row = [type, make, model, chassiss, registration, owner, wulp, innermatch[1].trim(), innerprelim, innerresidual, innermatch[3].trim(), innerDescription, innerReferences];
                  innerrows.push(row);
                }
              }
    
              else if (description.includes('This item of plant is fitted with an emergency stop device.')) {
                description = `This item of plant is fitted with an emergency stop device.
    
                The emergency stop must meet all of the following criteria whilst this item of plant is in operation:
                
                1. Is operational
                2. Is coloured red with yellow background
                3. Is clearly labeled as to purpose and method of operation
                4. Is easily accessible to the operator(s) at all times whilst operating this item of plant
                5. Resetting of emergency stop does not automatically restart machine
                6. Is located at each operator control station.
                
                Note: All operators must be familiar with the use and effects of actuation of the emergency stop device.
                `
                references = '';
                const theRestDescription = match[4].replace(description,'').trim();
                // console.log('theRestDescription: ',theRestDescription);
                const subHazards = theRestDescription.matchAll(
                  /^([A-Z, ]+)(\b(?:CRITICAL|HIGH|MEDIUM|LOW)\b[\W\w]+?)\n[\W]+?Risk Treatments in Place:([\W\w]+?)\n([\W\w]+)/gim
                )
                
                for (const innermatch of subHazards) {
                  
                  const innerprelim = innermatch[2].trim().split('  ')[0];
                  const innerresidual = innermatch[2].trim().replace(innerprelim,'').trim();
                  const innerDescription = `"${innermatch[4].trim().replace(/"/g,'""')}"`
                 
                  // insert row
                  const row = [type, make, model, chassiss, registration, owner, wulp, innermatch[1].trim(), innerprelim, innerresidual, innermatch[3].trim(), innerDescription, innerReferences];
                  innerrows.push(row);
                }
    
              }

              else if (description.includes(`The manufacturer's operation handbook has been supplied for this item of plant.`)) {
                description = `
                The manufacturer's operation handbook has been supplied for this item of plant.

                This handbook must be available at all times to all potential operators and supervisory staff. All potential operators must read and be familiar with
                this handbook prior to operating.

                A complete risk assessment/Job Safety Analysis must be undertaken covering all operating processes and environments associated with this item of
                plant. SWMS should be produced for specific tasks associated with use of this item of plant.
                `
                references = '';
                const theRestDescription = match[4].replace(description,'').trim();
                // console.log('theRestDescription: ',theRestDescription);
                const subHazards = theRestDescription.matchAll(
                  /^([A-Z, ]+)(\b(?:CRITICAL|HIGH|MEDIUM|LOW)\b[\W\w]+?)\n[\W]+?Risk Treatments in Place:([\W\w]+?)\n([\W\w]+)/gim
                )
                
                for (const innermatch of subHazards) {
                
                  const innerprelim = innermatch[2].trim().split('  ')[0];
                  const innerresidual = innermatch[2].trim().replace(innerprelim,'').trim();
    
                  const innerDescription = `"${innermatch[4].trim().replace(/"/g,'""')}"`
                 
                  // insert row
                  const row = [type, make, model, chassiss, registration, owner, wulp, innermatch[1].trim(), innerprelim, innerresidual, innermatch[3].trim(), innerDescription, innerReferences];
                  innerrows.push(row);
                }

              }

              else if (description.includes('This item of plant is in an acceptable general and mechanical condition.')) {
                description = `This item of plant is in an acceptable general and mechanical condition. Ensure that a maintenance & inspection regime is in place to ensure that
                this is the case at all times whilst this item of plant is in operation.`
                references = '';
                const theRestDescription = match[4].replace(description,'').trim();
                // console.log('theRestDescription: ',theRestDescription);
                const subHazards = theRestDescription.matchAll(
                  /^([A-Z, ]+)(\b(?:CRITICAL|HIGH|MEDIUM|LOW)\b[\W\w]+?)\n[\W]+?Risk Treatments in Place:([\W\w]+?)\n([\W\w]+)/gim
                )
                
                for (const innermatch of subHazards) {
               
                  const innerprelim = innermatch[2].trim().split('  ')[0];
                  const innerresidual = innermatch[2].trim().replace(innerprelim,'').trim();
                  const innerDescription = `"${innermatch[4].trim().replace(/"/g,'""')}"`
                
    
                  // insert row
                  const row = [type, make, model, chassiss, registration, owner, wulp, innermatch[1].trim(), innerprelim, innerresidual, innermatch[3].trim(), innerDescription, innerReferences];
                  innerrows.push(row);
                }
              }

              else if (description.includes(`Safe Operation Procedures are available for this Tipper. `)) {
                description = `Safe Operation Procedures are available for this Tipper. The information in the Safe Operation Procedures must be followed at all times whilst
                operating this Tipper.`
                references = '';
                const theRestDescription = match[4].replace(description,'').trim();
                // console.log('theRestDescription: ',theRestDescription);
                const subHazards = theRestDescription.matchAll(
                  /^([A-Z, ]+)(\b(?:CRITICAL|HIGH|MEDIUM|LOW)\b[\W\w]+?)\n[\W]+?Risk Treatments in Place:([\W\w]+?)\n([\W\w]+)/gim
                )
                
                for (const innermatch of subHazards) {
                
                  const innerprelim = innermatch[2].trim().split('  ')[0];
                  const innerresidual = innermatch[2].trim().replace(innerprelim,'').trim();
                  const innerDescription = `"${innermatch[4].trim().replace(/"/g,'""')}"`
           
                  // insert row
                  const row = [type, make, model, chassiss, registration, owner, wulp, innermatch[1].trim(), innerprelim, innerresidual, innermatch[3].trim(), innerDescription, innerReferences];
                  innerrows.push(row);
                }
              }
              else if (description.includes(`No fire extinguishers are installed on this item of plant.`)) {
                description = `No fire extinguishers are installed on this item of plant. Fire extinguisher(s) to AS 1841 must be present and fully functional and serviceable at all
                times. They must be readily accessible to the operator. Regular inspections must also be carried out in accordance with the manufacturer’s
                requirements and AS 1851

                Legislation: State Health & Safety Legislation & Regulation`
                references = '';
                const theRestDescription = match[4].replace(description,'').trim();
                // console.log('theRestDescription: ',theRestDescription);
                const subHazards = theRestDescription.matchAll(
                  /^([A-Z, ]+)(\b(?:CRITICAL|HIGH|MEDIUM|LOW)\b[\W\w]+?)\n[\W]+?Risk Treatment Required:([\W\w]+?)\n([\W\w]+)/gim
                )
                
                for (const innermatch of subHazards) {
                 
                  const innerprelim = innermatch[2].trim().split('  ')[0];
                  const innerresidual = innermatch[2].trim().replace(innerprelim,'').trim();
                  const innerDescription = `"${innermatch[4].trim().replace(/"/g,'""')}"`
          
                  // insert row
                  const row = [type, make, model, chassiss, registration, owner, wulp, innermatch[1].trim(), innerprelim, innerresidual, innermatch[3].trim(), innerDescription, innerReferences];
                  innerrows.push(row);
                }
              }
              else if (description.includes(`This item of plant must be fitted with an emergency stop device which meets the following criteria prior to operation.`)) {
                description = `This item of plant must be fitted with an emergency stop device which meets the following criteria prior to operation.

                1. Is operational
                2. Is coloured red with yellow background
                3. Is clearly labelled as to purpose and method of operation
                4. Is easily accessible to the operator(s) at all times whilst operating this item of plant
                5. Resetting of emergency stop does not automatically restart machine
                6. Is located at each operator control station
                7. Be designed to -
                - Not impair the effectiveness of other safety functions
                - Note: it can be necessary to ensure the continuing operation of auxiliary equipment such as steering & braking devices
                - Be so designed, that after actuation of the emergency stop device, hazardous movements and operations of the machine are stopped in an
                appropriate manner without creating additional hazards and without further intervention
                - Note: appropriate manner can include optimal deceleration rate or necessity for predetermined shutdown sequence and so on
                - A risk assessment must be conducted to confirm that no additional hazards have been created
                - More than one emergency stop may be required
                - Be a complimentary protective measure and shall not be applied as a substitute for safeguarding measures and other functions or safety measures
                - Be designed so that a decision to activate the emergency stop device does not require the consideration of the resultant effects

                Once fitted it must be serviceable at all times whilst this item of plant is in operation. All operators must be familiar with the use and effects of
                actuation of the emergency stop device.
                Assessor Comments: Cab Emergency stop label missing - install.`
                references = '';
                const theRestDescription = match[4].replace(description,'').trim();
                // console.log('theRestDescription: ',theRestDescription);
                const subHazards = theRestDescription.matchAll(
                  /^([A-Z, ]+)(\b(?:CRITICAL|HIGH|MEDIUM|LOW)\b[\W\w]+?)\n[\W]+?Risk Treatment Required:([\W\w]+?)\n([\W\w]+)/gim
                )
                
                for (const innermatch of subHazards) {
                  const innerprelim = innermatch[2].trim().split('  ')[0];
                  const innerresidual = innermatch[2].trim().replace(innerprelim,'').trim();
                  const innerDescription = `"${innermatch[4].trim().replace(/"/g,'""')}"`

                  // insert row
                  const row = [type, make, model, chassiss, registration, owner, wulp, innermatch[1].trim(), innerprelim, innerresidual, innermatch[3].trim(), innerDescription, innerReferences];
                  innerrows.push(row);
                }
              }
              else if (description.includes(`Ensure that all operators follow approved SWMS/SOP`)) {
                description = `Ensure that all operators follow approved SWMS/SOP when loading and unloading this machine to and from a flat top truck or trailer, low loader or tilt tray.`
                references = '';
                const theRestDescription = match[4].replace(description,'').trim();
                // console.log('theRestDescription: ',theRestDescription);
                const subHazards = theRestDescription.matchAll(
                  /^([A-Z, ]+)(\b(?:CRITICAL|HIGH|MEDIUM|LOW)\b[\W\w]+?)\n[\W]+?Risk Treatment Required:([\W\w]+?)\n([\W\w]+)/gim
                )
                
                for (const innermatch of subHazards) {

                  const innerprelim = innermatch[2].trim().split('  ')[0];
                  const innerresidual = innermatch[2].trim().replace(innerprelim,'').trim();
                  const innerDescription = `"${innermatch[4].trim().replace(/"/g,'""')}"`

                  // insert row
                  const row = [type, make, model, chassiss, registration, owner, wulp, innermatch[1].trim(), innerprelim, innerresidual, innermatch[3].trim(), innerDescription, innerReferences];
                  innerrows.push(row);
                }
              }
              else if (description.includes(`The assessor has indicated that this item of plant has or has had structural damage`)) {
                description = ` The assessor has indicated that this item of plant has or has had structural damage. Details of this are contained in the assessor comments below
                or in the notes section at the rear of this report. If the damage is current it must be rectified immediately. Previous or non structural damage must be
                monitored as part of the start up check list and maintenance programme.
      
                Legislation: State Health & Safety Legislation & Regulation
                Assessor Comments: Rear grill broken`
                references = '';
                const theRestDescription = match[4].replace(description,'').trim();
                // console.log('theRestDescription: ',theRestDescription);
                const subHazards = theRestDescription.matchAll(
                  /^([A-Z, ]+)(\b(?:CRITICAL|HIGH|MEDIUM|LOW)\b[\W\w]+?)\n[\W]+?Risk Treatment Required:([\W\w]+?)\n([\W\w]+)/gim
                )
                
                for (const innermatch of subHazards) {

                  const innerprelim = innermatch[2].trim().split('  ')[0];
                  const innerresidual = innermatch[2].trim().replace(innerprelim,'').trim();
                  const innerDescription = `"${innermatch[4].trim().replace(/"/g,'""')}"`

                  // insert row
                  const row = [type, make, model, chassiss, registration, owner, wulp, innermatch[1].trim(), innerprelim, innerresidual, innermatch[3].trim(), innerDescription, innerReferences];
                  innerrows.push(row);
                }
              }
               else if (description.includes(`Source or develop Safe Operation Procedures for this Tipper`)) {
                description = ` Source or develop Safe Operation Procedures for this Tipper. (Safe Operation Procedures are available via the Custom Reports section of Plant Assessor)`
                references = '';
                const theRestDescription = match[4].replace(description,'').trim();
                const subHazards = theRestDescription.matchAll(
                  /^([A-Z, ]+)(\b(?:CRITICAL|HIGH|MEDIUM|LOW)\b[\W\w]+?)\n[\W]+?Risk Treatment Required:([\W\w]+?)\n([\W\w]+)/gim
                )
                
                for (const innermatch of subHazards) {
                  const innerprelim = innermatch[2].trim().split('  ')[0];
                  const innerresidual = innermatch[2].trim().replace(innerprelim,'').trim();
                  const innerDescription = `"${innermatch[4].trim().replace(/"/g,'""')}"`
                  // insert row
                  const row = [type, make, model, chassiss, registration, owner, wulp, innermatch[1].trim(), innerprelim, innerresidual, innermatch[3].trim(), innerDescription, innerReferences];
                  innerrows.push(row);
                }
              }

              else if (description.includes(`This item of plant has hazard warning labels re: Entanglement/Entrapment,`)) {
                description = `This item of plant has hazard warning labels re: Entanglement/Entrapment, stand clear. These labels must be present and fully functional and
                serviceable at all times.`
                references = '';
                const theRestDescription = match[4].replace(description,'').trim();
                const subHazards = theRestDescription.matchAll(
                  /^([A-Z, ]+)(\b(?:CRITICAL|HIGH|MEDIUM|LOW)\b[\W\w]+?)\n[\W]+?Risk Treatments in Place:([\W\w]+?)\n([\W\w]+)/gim
                )
                
                for (const innermatch of subHazards) {
                  
                  const innerprelim = innermatch[2].trim().split('  ')[0];
                  const innerresidual = innermatch[2].trim().replace(innerprelim,'').trim();
                  const innerDescription = `"${innermatch[4].trim().replace(/"/g,'""')}"`
                 
                  // insert row
                  const row = [type, make, model, chassiss, registration, owner, wulp, innermatch[1].trim(), innerprelim, innerresidual, innermatch[3].trim(), innerDescription, innerReferences];
                  innerrows.push(row);
                }
              }
    
        }
         // loop then compare the registration number with plantID.csv
        //  let plantID = '';
        //  for (const plantIDrow of plantIDrows) {
        //     const plantIDrowArray = plantIDrow.split(',');
        //     console.log('plantIDrowArray: ',plantIDrowArray)
        //     if(plantIDrowArray[2] === registration.replace(/[^\w]/gi, '').toLowerCase()) {
        //       plantID = plantIDrowArray[0].trim();
        //       console.log('plantID: ',plantID);
        //     }
        //   }

       
      const row = [filename, type, make, model, assetNumber, serialNumber, date, owner, wulp, hazardTitle, prelim, residual, riskTreatmentsTitle,`"${description.replace(/"/g,'""')}"`, references];
      //  console.log('row: ',row); 
      riskReportRows.push(row);
        if (innerrows.length > 0) {
          for (const innerrow of innerrows) {
          riskReportRows.push(innerrow);
        }
      }
      }
   
      const csv = riskReportRows.map(row => row.join(';')).join('\r\n') + '\r\n';
      fs.appendFileSync('output-Forklift.csv', csv);
      riskReportRows = [];
      
    });
  }
}

     
    
     


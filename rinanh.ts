import * as pdfUtil from 'pdf-to-text';
import * as fs from 'fs';

// var pdf_path = 'BackhoeLoader.pdf';
var pdf_path = 'Risk Management Reports//batch3/MATSO.pdf';
var dir_path = 'Risk Management Reports/batch2/';  
var pdf_paths: string[] = [];
var files = fs.readdirSync(dir_path);

//Omit option to extract all text from the pdf file
let rows : string[][]= [];
  rows.push(['Type', 'Make', 'Model', 'Chassis / VIN','Registration', 'Owner', 'WULP', 'Hazard Title', 'Prelim Risk Rating', 'Residual Risk Rating', 'Risk Treatments Title', 'Risk Treatments Description', 'References']);
// for (const file of files ) {
//   console.log('file: ',file);
//   const pdf_path = dir_path + file;
  pdfUtil.pdfToText(pdf_path, function (err, data: string) {
    if (err) throw err;
  
    const typeMakeModel = data.matchAll(
      /^\bTYPE\b([\W\w]+?)\n\bMAKE\b([\W\w]+?)\n\bMODEL\b([^\n]*)([\W\w]+?)Report Number([\W\w]+?)State/gm
    )
  let type: string = ''
  let make: string = ''
  let model: string = ''
  let chassiss: string = ''
  let registration: string = ''
  let owner: string = '';
  let wulp: string = '';
  
  
    for (const match of typeMakeModel) {
  
        console.log('match 1: ',match[1].trim());
        type = match[1].trim();
        // console.log('match 2: ',match[2].trim());
        make = match[2].trim();
        // console.log('match 3: ',match[3].trim());
        model = match[3].trim();
        // console.log('match 4: ',match[4].trim());
        const arr4 = match[4].trim().split('\n');
        // console.log('arr4: ',arr4);
        for (const item of arr4) {
          if (item.includes('CHASSIS')) {
            chassiss = item.replace('CHASSIS / VIN','').trim();
          }
          if (item.includes('REGISTRATION')) {
            registration = item.replace('REGISTRATION','').trim();
          }
        }
  
        // console.log('match 5: ',match[5]);
        const arr5 = match[5].trim().split('\n');
        // console.log('arr5: ',arr5);
        for (const item of arr5) {
          if (item.includes('Owner')) {
            owner = item.replace('Owner','').trim();
          }
          if (item.includes('WULP')) {
            wulp = item.replace('WULP','').trim();
          }
        }
        break;
       }
  
    const searchResults = data.matchAll(
      /^([A-Z, ]+)(\b(?:CRITICAL|HIGH|MEDIUM|LOW)\b[\W\w]+?)\n[\W]+?Risk (?:Treatments in Place|Treatment Required):([\W\w]+?)\n([\W\w]+?)References:([\W\w]+?)\n/gim
    );
  //References:([\W\w]+?)
  
  for (const match of searchResults) {
    // console.log('match 1: ',match[1].trim());
    // console.log('match 2: ',match[2].trim());
    // console.log('match 3: ',match[3].trim());
    // console.log('match 4: ',match[4]);
    // console.log('match 5: ',match[5]);
    let prelim = match[2].trim().split('  ')[0];
    let residual = match[2].trim().replace(prelim,'').trim().split('  ')[0];
  
    let hazardTitle = match[1].trim();
    const riskTreatmentsTitle = match[3].trim();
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
      if (description.includes('Risk Treatments in Place:')) {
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
                // console.log('match 1: ',innermatch[1].trim());
                // console.log('match 2: ',innermatch[2].trim());
                // console.log('match 3: ',innermatch[3].trim());
                // console.log('match 4: ',innermatch[4]);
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
                // console.log('match 1: ',innermatch[1].trim());
                // console.log('match 2: ',innermatch[2].trim());
                // console.log('match 3: ',innermatch[3].trim());
                // console.log('match 4: ',innermatch[4]);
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
                // console.log('match 1: ',innermatch[1].trim());
                // console.log('match 2: ',innermatch[2].trim());
                // console.log('match 3: ',innermatch[3].trim());
                // console.log('match 4: ',innermatch[4]);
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
                // console.log('match 1: ',innermatch[1].trim());
                // console.log('match 2: ',innermatch[2].trim());
                // console.log('match 3: ',innermatch[3].trim());
                // console.log('match 4: ',innermatch[4]);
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
                // console.log('match 1: ',innermatch[1].trim());
                // console.log('match 2: ',innermatch[2].trim());
                // console.log('match 3: ',innermatch[3].trim());
                // console.log('match 4: ',innermatch[4]);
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
                // console.log('match 1: ',innermatch[1].trim());
                // console.log('match 2: ',innermatch[2].trim());
                // console.log('match 3: ',innermatch[3].trim());
                // console.log('match 4: ',innermatch[4]);
                const innerprelim = innermatch[2].trim().split('  ')[0];
                const innerresidual = innermatch[2].trim().replace(innerprelim,'').trim();
                const innerDescription = `"${innermatch[4].trim().replace(/"/g,'""')}"`
  
                // insert row
                const row = [type, make, model, chassiss, registration, owner, wulp, innermatch[1].trim(), innerprelim, innerresidual, innermatch[3].trim(), innerDescription, innerReferences];
                innerrows.push(row);
              }
            }
  
      }
    const row = [type, make, model, chassiss, registration, owner, wulp, hazardTitle, prelim, residual, riskTreatmentsTitle,`"${description.replace(/"/g,'""')}"`, references];
    //  console.log('row: ',row); 
     rows.push(row);
      if (innerrows.length > 0) {
        for (const innerrow of innerrows) {
        rows.push(innerrow);
      }
     }
    }
  
    // console.log('rows: ',rows);
    const csv = rows.map(row => row.join(';')).join('\r\n');
    fs.appendFileSync('rinanh.csv', csv);
    rows = [];
  });
// }

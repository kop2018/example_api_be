import { Injectable } from '@nestjs/common';
import { REWARD_DISTRIBUTION_ABI } from './reward_distribution';
import {
  Address,
  encodeAbiParameters,
  encodeFunctionData,
  parseUnits,
} from 'viem';
import { getMEEVersion, MEEVersion } from '@biconomy/abstractjs';

export const meeVersion = MEEVersion.V2_1_0;
export const meeVersionConfig = getMEEVersion(meeVersion);

@Injectable()
export class AppService {
  async getPrepare(instructions: any) {
    const url = 'https://api.biconomy.io/v1/mee/prepare7702';
    const options = {
      method: 'POST',
      headers: {
        'X-API-Key': process.env.BICONOMY_API_KEY,
        'Content-Type': 'application/json',
      },
      body: `{"mode":"eoa-7702","ownerAddress":"0xcdD7D9594A3E2836FBfb0b785D8cA8cca6a57264","instructions":${instructions}}`,
    };

    console.log('getPrepare request body:', options.body);

    try {
      const response = await fetch(url, options);
      const data = await response.json();

      console.log('prepare7702 response status:', response.status);
      console.log('prepare7702 response data:', data);

      if (!response.ok) {
        console.error('prepare7702 error:', data);
        throw new Error(`prepare7702 failed: ${JSON.stringify(data)}`);
      }

      return data;
    } catch (error) {
      console.error('getPrepare error:', error);
      throw error;
    }
  }

  async getQuote(authorization: any, instructions: any) {
    const auth = JSON.parse(authorization);
    const instr = JSON.parse(instructions);

    const requestData = {
      sponsorship: true,
      mode: 'eoa-7702',
      ownerAddress: '0xDbB40A42aB3FE170ac0ee37089eb9081d2999263',
      instructions: instr,
      delegate: true,
    };
    const url = 'https://api.biconomy.io/v1/mee/quote';
    const options = {
      method: 'POST',
      headers: {
        'X-API-Key': process.env.BICONOMY_API_KEY,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        ...requestData,
        // authorizations: [auth],
      }),
    };

    console.log(options);

    try {
      const response = await fetch(url, options);
      const data = await response.json();
      console.log(data);
      return data;
    } catch (error) {
      throw error;
    }
  }

  async buildInstructions() {
    const proofs = [
      {
        epoch: 7,
        amount: 0.001,
        merkleProof: [
          '0xa86d54e9aab41ae5e520ff0062ff1b4cbd0b2192bb01080a058bb170d84e6457',
        ],
        token: '0x833589fcd6edb6e08f4c7c32d4f71b54bda02913',
      },
    ];

    // const encodedCalls = proofs.map((proof) => {
    //   const decimals = 6;

    //   return encodeFunctionData({
    //     abi: REWARD_DISTRIBUTION_ABI,
    //     functionName: 'claim',
    //     args: [
    //       BigInt(proof.epoch),
    //       parseUnits(proof.amount.toString(), decimals),
    //       proof.merkleProof as `0x${string}`[],
    //     ],
    //   });
    // });

    // Test single claim call instead of multicall
    const requestBody = {
      functionSignature:
        'function claim(uint256 epoch, uint256 amount, bytes32[] merkleProof)',
      args: [
        proofs[0].epoch.toString(),
        parseUnits(proofs[0].amount.toString(), 6).toString(),
        proofs[0].merkleProof,
      ],
      to: '0xe79f1C4b116E16429fFa1e1884A55083bE03466C',
      chainId: 8453,
      value: '0',
    };

    const harvestInstruction = await fetch(
      'https://api.biconomy.io/v1/instructions/build',
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-API-Key': process.env.BICONOMY_API_KEY,
        },
        body: JSON.stringify(requestBody),
      },
    );

    try {
      const data = await harvestInstruction.json();
      console.log(data);
      return data;
    } catch (error) {
      throw error;
    }
  }

  async execute(data: any) {
    console.log('Executing with data:', data);
    const executeResponse = await fetch(
      'https://api.biconomy.io/v1/mee/execute',
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-API-Key': process.env.BICONOMY_API_KEY,
        },
        body: JSON.stringify(data),
      },
    );

    const { supertxHash } = await executeResponse.json();
    console.log(`Transaction executed:`, supertxHash);

    return supertxHash;
  }

  async deployNexusOnChain(V2AccountAddress: Address, ownerAddress: Address) {
    const updateImplementationCalldata = encodeFunctionData({
      abi: [
        {
          name: 'updateImplementation',
          type: 'function',
          stateMutability: 'nonpayable',
          inputs: [{ type: 'address', name: 'newImplementation' }],
          outputs: [],
        },
      ],
      functionName: 'updateImplementation',
      args: [meeVersionConfig.implementationAddress as `0x${string}`],
    });

    const updateImplementationTransaction = {
      to: V2AccountAddress,
      data: updateImplementationCalldata,
    };

    const initData = encodeFunctionData({
      abi: [
        {
          name: 'initNexusWithDefaultValidator',
          type: 'function',
          stateMutability: 'nonpayable',
          inputs: [{ type: 'bytes', name: 'data' }],
          outputs: [],
        },
      ],
      functionName: 'initNexusWithDefaultValidator',
      args: [ownerAddress as `0x${string}`],
    });

    const initDataWithBootstrap = encodeAbiParameters(
      [
        { name: 'bootstrap', type: 'address' },
        { name: 'initData', type: 'bytes' },
      ],
      [meeVersionConfig.bootStrapAddress as Address, initData],
    );

    const initializeNexusCalldata = encodeFunctionData({
      abi: [
        {
          name: 'initializeAccount',
          type: 'function',
          stateMutability: 'nonpayable',
          inputs: [{ type: 'bytes', name: 'data' }],
          outputs: [],
        },
      ],
      functionName: 'initializeAccount',
      args: [initDataWithBootstrap],
    });

    const initializeNexusTransaction = {
      to: V2AccountAddress,
      data: initializeNexusCalldata,
    };
    // const migrateToNexusResponse = await V2Account.sendTransaction(
    //   [updateImplementationTransaction, initializeNexusTransaction],
    //   {
    //     paymasterServiceData: { mode: PaymasterMode.SPONSORED },
    //   },
    // );

    // const hash = await migrateToNexusResponse.waitForTxHash();
    // console.log("Transaction hash:", hash);

    return { updateImplementationTransaction, initializeNexusTransaction };
  }

  async buildInstructionsMigrate() {
    const V2AccountAddress =
      '0xDbB40A42aB3FE170ac0ee37089eb9081d2999263' as Address;
    const ownerAddress =
      '0xcdD7D9594A3E2836FBfb0b785D8cA8cca6a57264' as Address;

    // Build instruction for updateImplementation transaction
    const updateImplRequestBody = {
      functionSignature:
        'function updateImplementation(address newImplementation)',
      args: [meeVersionConfig.implementationAddress],
      to: V2AccountAddress,
      chainId: 8453,
      value: '0',
    };

    // Build instruction for initializeAccount transaction
    const initDataWithBootstrap = encodeAbiParameters(
      [
        { name: 'bootstrap', type: 'address' },
        { name: 'initData', type: 'bytes' },
      ],
      [
        meeVersionConfig.bootStrapAddress as Address,
        encodeFunctionData({
          abi: [
            {
              name: 'initNexusWithDefaultValidator',
              type: 'function',
              stateMutability: 'nonpayable',
              inputs: [{ type: 'bytes', name: 'data' }],
              outputs: [],
            },
          ],
          functionName: 'initNexusWithDefaultValidator',
          args: [ownerAddress as `0x${string}`],
        }),
      ],
    );

    const initAccountRequestBody = {
      functionSignature: 'function initializeAccount(bytes data)',
      args: [initDataWithBootstrap],
      to: V2AccountAddress,
      chainId: 8453,
      value: '0',
    };

    try {
      // Build first instruction (updateImplementation)
      const updateImplResponse = await fetch(
        'https://api.biconomy.io/v1/instructions/build',
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'X-API-Key': process.env.BICONOMY_API_KEY,
          },
          body: JSON.stringify(updateImplRequestBody),
        },
      );

      // Build second instruction (initializeAccount)
      const initAccountResponse = await fetch(
        'https://api.biconomy.io/v1/instructions/build',
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'X-API-Key': process.env.BICONOMY_API_KEY,
          },
          body: JSON.stringify(initAccountRequestBody),
        },
      );

      const updateImplData = await updateImplResponse.json();
      const initAccountData = await initAccountResponse.json();

      console.log('Update Implementation Instruction:', updateImplData);
      console.log('Initialize Account Instruction:', initAccountData);

      // Extract the actual instructions from the API response
      // Each response has format: { instructions: [...] }
      const extractedInstructions = [
        ...updateImplData.instructions,
        ...initAccountData.instructions,
      ];

      console.log(
        'Extracted instructions:',
        JSON.stringify(extractedInstructions, null, 2),
      );

      // Call getPrepare with the extracted instructions
      console.log('Parsed instructions:', extractedInstructions);
      const prepareResult = await this.getPrepare(
        JSON.stringify(extractedInstructions),
      );

      console.log('Prepare Result:', prepareResult);

      return {
        instructions: {
          updateImplementation: updateImplData,
          initializeAccount: initAccountData,
        },
        prepareResult,
      };
    } catch (error) {
      console.error('Error building migrate instructions:', error);
      throw error;
    }
  }
}
